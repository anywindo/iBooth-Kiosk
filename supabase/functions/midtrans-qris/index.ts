import "@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "@supabase/supabase-js";
import {
  isMidtransPaidConfirmation,
  isPendingPaymentStatus,
  isStoredPaidStatus,
  shouldKeepStoredPaidStatus,
} from "../_shared/midtransPaid.ts";
import { consumeSharedRateLimit } from "../_shared/rateLimit.ts";
import { resolveChargeTenantId } from "../_shared/tenantScope.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const ORDER_ID_REGEX = /^[a-zA-Z0-9._~-]{4,64}$/;
const TERMINAL_STATUSES = new Set(["settlement", "expire", "cancel", "deny"]);

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function getServiceSupabase() {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function generateOrderId(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const suffix = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `IB-${Date.now()}-${suffix}`;
}

function parseMidtransTime(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const trimmed = value.trim();
  // Midtrans timestamps are GMT+7 in "YYYY-MM-DD HH:MM:SS" format
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(trimmed)) {
    return `${trimmed.replace(" ", "T")}+07:00`;
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function isPaidStatus(
  status: unknown,
  fraudStatus: unknown,
  statusCode: unknown = "200"
): boolean {
  return isMidtransPaidConfirmation(statusCode, status, fraudStatus);
}

function extractActionUrl(actions: unknown, name: string): string {
  if (!Array.isArray(actions)) return "";
  const match = actions.find(
    (item) => item && typeof item === "object" && (item as Record<string, unknown>).name === name
  ) as Record<string, unknown> | undefined;
  return typeof match?.url === "string" ? match.url : "";
}

function positivePrice(value: unknown): number | null {
  const amount = Number(value);
  return Number.isInteger(amount) && amount >= 1000 ? amount : null;
}

function resolveChargeAmount(params: {
  transactionType: "session" | "reprint";
  defaultPriceIdr: unknown;
  tenantReprintPriceIdr: unknown;
  devicePriceOverrideIdr: unknown;
  deviceReprintPriceOverrideIdr: unknown;
}): number | null {
  const sessionPrice =
    positivePrice(params.devicePriceOverrideIdr) ?? positivePrice(params.defaultPriceIdr);
  if (!sessionPrice) return null;
  if (params.transactionType !== "reprint") return sessionPrice;
  return (
    positivePrice(params.deviceReprintPriceOverrideIdr) ??
    positivePrice(params.tenantReprintPriceIdr) ??
    sessionPrice
  );
}

function callerOwnsPayment(
  payment: { tenant_id?: string | null; created_by?: string | null },
  userId: string,
  tenantIds: Set<string>
): boolean {
  if (payment.tenant_id) return tenantIds.has(payment.tenant_id);
  return Boolean(payment.created_by && payment.created_by === userId);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const serverKey = (Deno.env.get("MIDTRANS_SERVER_KEY") || "").trim();
  if (!serverKey) {
    return jsonResponse(
      { error: "MIDTRANS_SERVER_KEY is not configured on Edge Function" },
      500
    );
  }

  const isProduction = Deno.env.get("MIDTRANS_IS_PRODUCTION") === "true";
  const baseUrl = isProduction
    ? "https://api.midtrans.com"
    : "https://api.sandbox.midtrans.com";
  const authHeader = `Basic ${btoa(`${serverKey}:`)}`;
  const supabase = getServiceSupabase();

  if (!supabase) {
    return jsonResponse({ error: "Supabase service client not configured" }, 500);
  }

  const reqAuth = req.headers.get("authorization") || "";
  const bearerMatch = reqAuth.match(/^Bearer\s+(.+)$/i);
  const jwt = bearerMatch ? bearerMatch[1].trim() : "";
  if (!jwt) {
    return jsonResponse({ error: "Unauthorized: missing Bearer token" }, 401);
  }

  const { data: userData, error: userErr } = await supabase.auth.getUser(jwt);
  if (userErr || !userData?.user) {
    return jsonResponse({ error: "Unauthorized: invalid token" }, 401);
  }

  const { data: memberships, error: memberErr } = await supabase
    .from("tenant_members")
    .select("tenant_id")
    .eq("user_id", userData.user.id);

  if (memberErr || !memberships?.length) {
    return jsonResponse({ error: "Forbidden: tenant membership required" }, 403);
  }

  const tenantIds = new Set(
    memberships
      .map((row) => String(row.tenant_id || ""))
      .filter(Boolean)
  );

  try {
    const body = await req.json();
    const action = String(body?.action || "");

    const rate = await consumeSharedRateLimit(
      supabase,
      `midtrans-qris:${userData.user.id}:${action || "unknown"}`,
      action === "charge" ? 20 : 60,
      60
    );
    if (!rate.allowed) {
      return jsonResponse(
        { error: "Too many payment requests", retryAfterSeconds: rate.retryAfterSeconds },
        429
      );
    }

    if (action === "charge") {
      const requestedTenantId = String(body?.tenantId || "").trim();
      const requestedDeviceId = String(body?.deviceId || "").trim();
      let deviceTenantId = "";
      if (requestedDeviceId) {
        const { data: deviceTenant } = await supabase
          .from("kiosk_devices")
          .select("tenant_id")
          .eq("device_id", requestedDeviceId)
          .maybeSingle();
        deviceTenantId = String(deviceTenant?.tenant_id || "");
        if (!deviceTenantId) {
          return jsonResponse({ error: "Kiosk device is not registered for this tenant" }, 403);
        }
      }

      const tenantResolution = resolveChargeTenantId({
        membershipTenantIds: tenantIds,
        requestedTenantId,
        deviceTenantId,
      });
      if (!tenantResolution.ok) {
        return jsonResponse({ error: tenantResolution.error }, tenantResolution.status);
      }
      const tenantId = tenantResolution.tenantId;

      const transactionType = body?.transactionType === "reprint" ? "reprint" : "session";
      const { data: tenant, error: tenantErr } = await supabase
        .from("tenants")
        .select("id, merchant_name, default_price_idr, reprint_price_idr")
        .eq("id", tenantId)
        .maybeSingle();
      if (tenantErr || !tenant) {
        return jsonResponse({ error: "Tenant pricing is unavailable" }, 500);
      }

      let devicePriceOverrideIdr: number | null = null;
      let deviceReprintPriceOverrideIdr: number | null = null;
      if (requestedDeviceId) {
        const { data: device } = await supabase
          .from("kiosk_devices")
          .select("price_override_idr, reprint_price_override_idr")
          .eq("tenant_id", tenantId)
          .eq("device_id", requestedDeviceId)
          .maybeSingle();
        if (!device) {
          return jsonResponse({ error: "Kiosk device is not registered for this tenant" }, 403);
        }
        devicePriceOverrideIdr = device.price_override_idr ?? null;
        deviceReprintPriceOverrideIdr = device.reprint_price_override_idr ?? null;
      }

      const rawAmount = resolveChargeAmount({
        transactionType,
        defaultPriceIdr: tenant.default_price_idr,
        tenantReprintPriceIdr: tenant.reprint_price_idr,
        devicePriceOverrideIdr,
        deviceReprintPriceOverrideIdr,
      });
      if (!rawAmount) {
        return jsonResponse({ error: "Tenant pricing is invalid" }, 500);
      }

      const merchantName = String(tenant.merchant_name || "iBooth Studio").trim().slice(0, 64) || "iBooth Studio";
      const rawAcquirer = String(body?.acquirer || "gopay").trim().toLowerCase();
      const acquirer = rawAcquirer === "airpay shopee" ? "airpay shopee" : "gopay";
      const itemName = transactionType === "reprint" ? "iBooth Cetak Ulang" : "iBooth Photo Session";

      const orderId = generateOrderId();
      const idempotencyKey = crypto.randomUUID();
      const supabaseUrl = (Deno.env.get("SUPABASE_URL") || "").replace(/\/+$/, "");

      const headers: Record<string, string> = {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: authHeader,
        "Idempotency-Key": idempotencyKey,
      };
      if (supabaseUrl) {
        headers["X-Override-Notification"] = `${supabaseUrl}/functions/v1/midtrans-webhook`;
      }

      const midtransRes = await fetch(`${baseUrl}/v2/charge`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          payment_type: "qris",
          transaction_details: {
            order_id: orderId,
            gross_amount: rawAmount,
          },
          qris: {
            acquirer,
          },
          item_details: [
            {
              id: "ibooth-session",
              price: rawAmount,
              quantity: 1,
              name: itemName,
            },
          ],
        }),
      });

      const data = await midtransRes.json();
      if (!midtransRes.ok || (data?.status_code && !["200", "201"].includes(String(data.status_code)))) {
        return jsonResponse(
          {
            error: data?.status_message || data?.error_messages?.[0] || "Midtrans QRIS charge failed",
            statusCode: data?.status_code,
          },
          midtransRes.ok ? 400 : midtransRes.status
        );
      }

      const qrString = typeof data?.qr_string === "string" ? data.qr_string : "";
      const qrUrl = extractActionUrl(data?.actions, "generate-qr-code");
      const qrUrlV2 = extractActionUrl(data?.actions, "generate-qr-code-v2");
      const status = String(data?.transaction_status || "pending");
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

      const { error: persistErr } = await supabase.from("kiosk_payments").upsert(
        {
          order_id: orderId,
          tenant_id: tenantId,
          created_by: userData.user.id,
          transaction_id: data?.transaction_id || null,
          merchant_name: merchantName,
          gross_amount: rawAmount,
          currency: data?.currency || "IDR",
          acquirer: data?.acquirer || acquirer,
          status,
          fraud_status: data?.fraud_status || null,
          qr_string: qrString || null,
          qr_url: qrUrl || null,
          qr_url_v2: qrUrlV2 || null,
          is_sandbox: !isProduction,
          raw_charge_response: data,
          expires_at: expiresAt,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "order_id" }
      );
      if (persistErr) {
        await fetch(`${baseUrl}/v2/${encodeURIComponent(orderId)}/cancel`, {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: authHeader,
          },
        }).catch(() => null);
        return jsonResponse({ error: "Failed to record QRIS payment ownership" }, 500);
      }

      return jsonResponse({
        orderId,
        transactionId: data?.transaction_id || null,
        status,
        grossAmount: rawAmount,
        qrString,
        qrUrl,
        qrUrlV2,
        isSandbox: !isProduction,
        simulatorUrl: !isProduction
          ? "https://simulator.sandbox.midtrans.com/v2/qris/index"
          : null,
        expiresAt,
      });
    }

    if (action === "status") {
      const orderId = String(body?.orderId || "").trim();
      if (!ORDER_ID_REGEX.test(orderId)) {
        return jsonResponse({ error: "Invalid orderId format" }, 400);
      }

      const { data: existing, error: existingErr } = await supabase
        .from("kiosk_payments")
        .select("order_id, tenant_id, created_by, transaction_id, status, fraud_status, issuer, settlement_time")
        .eq("order_id", orderId)
        .maybeSingle();

      if (existingErr) {
        return jsonResponse({ error: "Failed to load QRIS payment" }, 500);
      }
      if (!existing || !callerOwnsPayment(existing, userData.user.id, tenantIds)) {
        return jsonResponse({ error: "Payment not found" }, 404);
      }

      const storedPaid = isStoredPaidStatus(existing.status, existing.fraud_status);
      if (storedPaid || TERMINAL_STATUSES.has(existing.status)) {
        return jsonResponse({
          orderId: existing.order_id,
          transactionId: existing.transaction_id,
          status: existing.status,
          fraudStatus: existing.fraud_status,
          statusCode: storedPaid ? "200" : "202",
          paid: storedPaid,
          issuer: existing.issuer || null,
          settlementTime: existing.settlement_time || null,
        });
      }

      const midtransRes = await fetch(
        `${baseUrl}/v2/${encodeURIComponent(orderId)}/status`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: authHeader,
          },
        }
      );

      const data = await midtransRes.json();
      if (!midtransRes.ok && midtransRes.status !== 404) {
        return jsonResponse(
          { error: data?.status_message || "Failed to fetch Midtrans status" },
          midtransRes.status
        );
      }

      const remoteStatus = String(data?.transaction_status || "pending");
      const fraudStatus = data?.fraud_status ? String(data.fraud_status) : null;
      const settlementTime = parseMidtransTime(data?.settlement_time);
      const paid = isPaidStatus(remoteStatus, fraudStatus, data?.status_code);
      const status = paid
        ? remoteStatus
        : remoteStatus === "settlement" || remoteStatus === "capture"
          ? "pending"
          : remoteStatus;

      if (shouldKeepStoredPaidStatus(existing.status, existing.fraud_status, paid)) {
        return jsonResponse({
          orderId: existing.order_id,
          transactionId: existing.transaction_id,
          status: existing.status,
          fraudStatus: existing.fraud_status,
          statusCode: "200",
          paid: true,
          issuer: existing.issuer || null,
          settlementTime: existing.settlement_time || null,
        });
      }

      if (supabase && data?.transaction_status) {
        try {
          await supabase
            .from("kiosk_payments")
            .update({
              transaction_id: data?.transaction_id || undefined,
              status,
              fraud_status: fraudStatus,
              issuer: data?.issuer || undefined,
              settlement_time: settlementTime || undefined,
              updated_at: new Date().toISOString(),
            })
            .eq("order_id", orderId);
        } catch {
          // Best-effort persistence
        }
      }

      return jsonResponse({
        orderId,
        transactionId: data?.transaction_id || null,
        status,
        fraudStatus,
        statusCode: String(data?.status_code || ""),
        paid,
        issuer: data?.issuer || null,
        settlementTime,
      });
    }

    if (action === "cancel") {
      const orderId = String(body?.orderId || "").trim();
      if (!ORDER_ID_REGEX.test(orderId)) {
        return jsonResponse({ error: "Invalid orderId format" }, 400);
      }

      const { data: ownedPayment, error: ownedErr } = await supabase
        .from("kiosk_payments")
        .select("order_id, tenant_id, created_by, status, fraud_status, transaction_id, issuer, settlement_time")
        .eq("order_id", orderId)
        .maybeSingle();
      if (ownedErr) {
        return jsonResponse({ error: "Failed to load QRIS payment" }, 500);
      }
      if (!ownedPayment || !callerOwnsPayment(ownedPayment, userData.user.id, tenantIds)) {
        return jsonResponse({ error: "Payment not found" }, 404);
      }

      const settledResponse = (payment: {
        status?: string | null;
        fraud_status?: string | null;
        transaction_id?: string | null;
      }) =>
        jsonResponse({
          orderId,
          canceled: false,
          paid: true,
          status: payment.status || "settlement",
          fraudStatus: payment.fraud_status || null,
          transactionId: payment.transaction_id || null,
          statusCode: "412",
          statusMessage: "Merchant cannot modify the status of the transaction",
        });

      if (isPaidStatus(ownedPayment.status, ownedPayment.fraud_status)) {
        return settledResponse(ownedPayment);
      }
      if (!isPendingPaymentStatus(ownedPayment.status)) {
        return jsonResponse({
          orderId,
          canceled: ownedPayment.status === "cancel",
          paid: false,
          status: ownedPayment.status,
        });
      }

      const persistPaidIfPending = async (remote: Record<string, unknown>) => {
        const remoteStatus = String(remote.transaction_status || "");
        const remoteFraud = remote.fraud_status ? String(remote.fraud_status) : null;
        if (!isPaidStatus(remoteStatus, remoteFraud, remote.status_code)) return false;
        await supabase
          .from("kiosk_payments")
          .update({
            transaction_id: remote.transaction_id ? String(remote.transaction_id) : ownedPayment.transaction_id,
            status: remoteStatus,
            fraud_status: remoteFraud,
            issuer: remote.issuer ? String(remote.issuer) : ownedPayment.issuer,
            settlement_time: parseMidtransTime(remote.settlement_time) || ownedPayment.settlement_time,
            updated_at: new Date().toISOString(),
          })
          .eq("order_id", orderId)
          .eq("status", "pending");
        const { data: current } = await supabase
          .from("kiosk_payments")
          .select("status, fraud_status")
          .eq("order_id", orderId)
          .maybeSingle();
        return Boolean(current && isPaidStatus(current.status, current.fraud_status));
      };

      const statusRes = await fetch(
        `${baseUrl}/v2/${encodeURIComponent(orderId)}/status`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: authHeader,
          },
        }
      );
      const statusData = (await statusRes.json().catch(() => ({}))) as Record<string, unknown>;
      if (statusRes.ok && (await persistPaidIfPending(statusData))) {
        return settledResponse({
          status: String(statusData.transaction_status || "settlement"),
          fraud_status: statusData.fraud_status ? String(statusData.fraud_status) : null,
          transaction_id: statusData.transaction_id ? String(statusData.transaction_id) : ownedPayment.transaction_id,
        });
      }

      const midtransRes = await fetch(
        `${baseUrl}/v2/${encodeURIComponent(orderId)}/cancel`,
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: authHeader,
          },
        }
      );

      const data = await midtransRes.json();
      const statusCode = String(data?.status_code || "");

      if (statusCode === "412") {
        const settledRes = await fetch(
          `${baseUrl}/v2/${encodeURIComponent(orderId)}/status`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
              Authorization: authHeader,
            },
          }
        );
        const settledData = (await settledRes.json().catch(() => ({}))) as Record<string, unknown>;
        if (settledRes.ok && (await persistPaidIfPending(settledData))) {
          return settledResponse({
            status: String(settledData.transaction_status || "settlement"),
            fraud_status: settledData.fraud_status ? String(settledData.fraud_status) : null,
            transaction_id: settledData.transaction_id
              ? String(settledData.transaction_id)
              : ownedPayment.transaction_id,
          });
        }
        return jsonResponse({
          orderId,
          canceled: false,
          paid: false,
          statusCode,
          statusMessage: data?.status_message || "Merchant cannot modify the status of the transaction",
        });
      }

      if (!midtransRes.ok && statusCode !== "200") {
        return jsonResponse(
          { error: data?.status_message || "Failed to cancel Midtrans transaction" },
          midtransRes.status
        );
      }

      const { data: cancelledRow } = await supabase
        .from("kiosk_payments")
        .update({
          status: "cancel",
          updated_at: new Date().toISOString(),
        })
        .eq("order_id", orderId)
        .eq("status", "pending")
        .select("status")
        .maybeSingle();

      if (!cancelledRow) {
        const { data: current } = await supabase
          .from("kiosk_payments")
          .select("status, fraud_status, transaction_id")
          .eq("order_id", orderId)
          .maybeSingle();
        if (current && isPaidStatus(current.status, current.fraud_status)) {
          return settledResponse(current);
        }
        return jsonResponse({
          orderId,
          canceled: current?.status === "cancel",
          paid: false,
          status: current?.status || ownedPayment.status,
        });
      }

      return jsonResponse({
        orderId,
        canceled: true,
        paid: false,
        status: "cancel",
      });
    }

    if (action === "claim_booth_pass" || action === "verify_booth_pass" || action === "revoke_booth_pass") {
      const orderId = String(body?.orderId || "").trim();
      if (!ORDER_ID_REGEX.test(orderId)) {
        return jsonResponse({ error: "Invalid orderId format" }, 400);
      }

      const { data: existing, error: existingErr } = await supabase
        .from("kiosk_payments")
        .select("order_id, tenant_id, created_by, status, fraud_status, booth_claimed_at, booth_pass_expires_at, booth_pass_revoked_at")
        .eq("order_id", orderId)
        .maybeSingle();

      if (existingErr) {
        return jsonResponse({ error: "Failed to load QRIS payment" }, 500);
      }
      if (!existing || !callerOwnsPayment(existing, userData.user.id, tenantIds)) {
        return jsonResponse({ error: "Payment not found" }, 404);
      }

      const paid = isPaidStatus(existing.status, existing.fraud_status);
      const now = Date.now();
      const expiresAtMs = existing.booth_pass_expires_at
        ? new Date(existing.booth_pass_expires_at).getTime()
        : 0;
      const claimed = Boolean(existing.booth_claimed_at);
      const revoked = Boolean(existing.booth_pass_revoked_at);
      const active = paid && claimed && !revoked && Number.isFinite(expiresAtMs) && expiresAtMs > now;

      if (action === "verify_booth_pass") {
        return jsonResponse({
          valid: active,
          orderId,
          expiresAt: existing.booth_pass_expires_at || null,
        });
      }

      if (action === "revoke_booth_pass") {
        if (!claimed || revoked) {
          return jsonResponse({ ok: true, revoked: false, orderId });
        }
        const { error: revokeErr } = await supabase
          .from("kiosk_payments")
          .update({
            booth_pass_revoked_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("order_id", orderId)
          .is("booth_pass_revoked_at", null);
        if (revokeErr) {
          return jsonResponse({ error: "Failed to revoke booth pass" }, 500);
        }
        return jsonResponse({ ok: true, revoked: true, orderId });
      }

      if (!paid) {
        return jsonResponse({ error: "Payment is not settled" }, 403);
      }
      if (revoked || (claimed && (!Number.isFinite(expiresAtMs) || expiresAtMs <= now))) {
        return jsonResponse({ error: "Booth pass already used" }, 409);
      }
      if (active) {
        return jsonResponse({
          orderId,
          expiresAt: existing.booth_pass_expires_at,
          claimed: true,
        });
      }

      const expiresAt = new Date(now + 4 * 60 * 60 * 1000).toISOString();
      const claimedAt = new Date(now).toISOString();
      const { data: claimedRow, error: claimErr } = await supabase
        .from("kiosk_payments")
        .update({
          booth_claimed_at: claimedAt,
          booth_pass_expires_at: expiresAt,
          booth_pass_revoked_at: null,
          updated_at: claimedAt,
        })
        .eq("order_id", orderId)
        .is("booth_claimed_at", null)
        .select("order_id, booth_pass_expires_at")
        .maybeSingle();

      if (claimErr) {
        return jsonResponse({ error: "Failed to claim booth pass" }, 500);
      }
      if (!claimedRow) {
        const { data: raced } = await supabase
          .from("kiosk_payments")
          .select("booth_claimed_at, booth_pass_expires_at, booth_pass_revoked_at, status, fraud_status")
          .eq("order_id", orderId)
          .maybeSingle();
        const racedExpires = raced?.booth_pass_expires_at
          ? new Date(raced.booth_pass_expires_at).getTime()
          : 0;
        if (
          raced &&
          isPaidStatus(raced.status, raced.fraud_status) &&
          raced.booth_claimed_at &&
          !raced.booth_pass_revoked_at &&
          racedExpires > Date.now()
        ) {
          return jsonResponse({
            orderId,
            expiresAt: raced.booth_pass_expires_at,
            claimed: true,
          });
        }
        return jsonResponse({ error: "Booth pass already used" }, 409);
      }

      return jsonResponse({
        orderId,
        expiresAt: claimedRow.booth_pass_expires_at,
        claimed: true,
      });
    }

    return jsonResponse({ error: `Unsupported action: ${action}` }, 400);
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : "Midtrans request failed" },
      500
    );
  }
});
