import "@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "@supabase/supabase-js";
import {
  hasWebhookPersistenceConfig,
  isMidtransPaidConfirmation,
  shouldKeepStoredPaidStatus,
} from "../_shared/midtransPaid.ts";
import { consumeSharedRateLimit } from "../_shared/rateLimit.ts";

const encoder = new TextEncoder();

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function sha512Hex(input: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-512", encoder.encode(input));
  return toHex(hash);
}

function timingSafeEqualHex(a: string, b: string): boolean {
  const normA = a.toLowerCase();
  const normB = b.toLowerCase();
  if (normA.length !== normB.length) return false;
  let diff = 0;
  for (let i = 0; i < normA.length; i++) {
    diff |= normA.charCodeAt(i) ^ normB.charCodeAt(i);
  }
  return diff === 0;
}

function parseMidtransTime(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(trimmed)) {
    return `${trimmed.replace(" ", "T")}+07:00`;
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function fetchMidtransStatus(orderId: string, serverKey: string) {
  const baseUrl = Deno.env.get("MIDTRANS_IS_PRODUCTION") === "true"
    ? "https://api.midtrans.com"
    : "https://api.sandbox.midtrans.com";
  try {
    const res = await fetch(
      `${baseUrl}/v2/${encodeURIComponent(orderId)}/status`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Basic ${btoa(`${serverKey}:`)}`,
        },
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as Record<string, unknown>;
    if (!data || String(data.order_id || orderId) !== orderId) return null;
    if (!data.transaction_status) return null;
    return data;
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const serverKey = (Deno.env.get("MIDTRANS_SERVER_KEY") || "").trim();
  if (!serverKey) {
    return jsonResponse({ error: "MIDTRANS_SERVER_KEY is not configured" }, 500);
  }

  try {
    // Non-strict JSON parsing so new Midtrans fields never break compatibility
    const notification = (await req.json()) as Record<string, unknown>;
    const orderId = String(notification?.order_id || "");
    const statusCode = String(notification?.status_code || "");
    const grossAmount = String(notification?.gross_amount || "");
    const signatureKey = String(notification?.signature_key || "").trim();

    if (!orderId || !statusCode || !grossAmount || !signatureKey) {
      return jsonResponse({ error: "Missing required notification fields" }, 400);
    }

    const expectedSignature = await sha512Hex(
      `${orderId}${statusCode}${grossAmount}${serverKey}`
    );
    const validSignature = timingSafeEqualHex(signatureKey, expectedSignature);

    // transaction_status is not signed. Confirm the live Midtrans status before
    // writing settlement, including when the notification signature matches.
    const verified = await fetchMidtransStatus(orderId, serverKey);
    if (!verified) {
      return jsonResponse(
        {
          error: validSignature
            ? "Failed to confirm Midtrans status"
            : "Invalid signature_key",
        },
        validSignature ? 502 : 403
      );
    }

    const verifiedAmount = Math.round(Number(verified.gross_amount)) || 0;
    const notifiedAmount = Math.round(Number(grossAmount)) || 0;
    if (verifiedAmount && notifiedAmount && verifiedAmount !== notifiedAmount) {
      return jsonResponse({ error: "Amount mismatch" }, 403);
    }

    const supabaseUrl = (Deno.env.get("SUPABASE_URL") || "").trim();
    const serviceKey = (Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "").trim();
    if (!hasWebhookPersistenceConfig(supabaseUrl, serviceKey)) {
      return jsonResponse({ error: "Supabase is not configured" }, 500);
    }

    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const rate = await consumeSharedRateLimit(supabase, `midtrans-webhook:${orderId}`, 30, 60);
    if (!rate.allowed) {
      return jsonResponse(
        { error: "Too many webhook requests", retryAfterSeconds: rate.retryAfterSeconds },
        429
      );
    }

    const verifiedStatus = String(verified.transaction_status || "pending");
    const verifiedFraud = verified.fraud_status ? String(verified.fraud_status) : null;
    const verifiedStatusCode = String(verified.status_code || "");
    const paid = isMidtransPaidConfirmation(
      verifiedStatusCode,
      verifiedStatus,
      verifiedFraud
    );
    const incomingStatus = paid
      ? verifiedStatus
      : verifiedStatus === "settlement" || verifiedStatus === "capture"
        ? "pending"
        : verifiedStatus;

    try {
      const { data: existing, error: lookupError } = await supabase
        .from("kiosk_payments")
        .select("status, fraud_status, gross_amount")
        .eq("order_id", orderId)
        .maybeSingle();

      if (lookupError) {
        return jsonResponse({ error: "Failed to load payment" }, 500);
      }
      if (!existing) {
        return jsonResponse({ ok: true, ignored: "unknown_order" });
      }

      const storedAmount = Math.round(Number(existing.gross_amount)) || 0;
      if (storedAmount && verifiedAmount && storedAmount !== verifiedAmount) {
        return jsonResponse({ error: "Amount mismatch" }, 403);
      }

      // Paid settlement/capture rows stay paid. Late expire, cancel, or pending writes must not overwrite them.
      if (shouldKeepStoredPaidStatus(existing.status, existing.fraud_status, paid)) {
        return jsonResponse({ ok: true, ignored: "already_paid" });
      }

      const settlementTime = parseMidtransTime(verified.settlement_time);

      const { error: updateError } = await supabase
        .from("kiosk_payments")
        .update({
          transaction_id: verified.transaction_id ? String(verified.transaction_id) : null,
          gross_amount: verifiedAmount || storedAmount,
          currency: verified.currency ? String(verified.currency) : "IDR",
          acquirer: verified.acquirer ? String(verified.acquirer) : "gopay",
          status: incomingStatus,
          fraud_status: verifiedFraud,
          issuer: verified.issuer ? String(verified.issuer) : null,
          settlement_time: settlementTime,
          raw_last_notification: verified,
          updated_at: new Date().toISOString(),
        })
        .eq("order_id", orderId);

      if (updateError) {
        return jsonResponse({ error: "Failed to persist payment" }, 500);
      }
    } catch {
      return jsonResponse({ error: "Failed to persist payment" }, 500);
    }

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : "Webhook processing failed" },
      400
    );
  }
});
