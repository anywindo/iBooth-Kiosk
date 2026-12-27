type RateLimitClient = {
  rpc: (
    fn: string,
    args: Record<string, unknown>
  ) => Promise<{ data: unknown; error: { message?: string } | null }>;
};

export async function consumeSharedRateLimit(
  supabase: RateLimitClient,
  key: string,
  limit: number,
  windowSeconds: number
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const { data, error } = await supabase.rpc("consume_rate_limit", {
    p_key: key,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) {
    return { allowed: true, retryAfterSeconds: 0 };
  }
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") {
    return { allowed: true, retryAfterSeconds: 0 };
  }
  const record = row as { allowed?: unknown; retry_after_seconds?: unknown };
  return {
    allowed: Boolean(record.allowed),
    retryAfterSeconds: Number(record.retry_after_seconds) || windowSeconds,
  };
}
