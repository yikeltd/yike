import type { SupabaseClient } from "@supabase/supabase-js";
import { isListingReportRateLimited } from "@/lib/reports/ip-rate-limit";

export type RateLimitRule = {
  max: number;
  windowMs: number;
};

const MEMORY_FALLBACK = new Map<string, number[]>();

function memoryLimited(key: string, rule: RateLimitRule): boolean {
  const now = Date.now();
  const prev = (MEMORY_FALLBACK.get(key) ?? []).filter((t) => now - t < rule.windowMs);
  if (prev.length >= rule.max) {
    MEMORY_FALLBACK.set(key, prev);
    return true;
  }
  prev.push(now);
  MEMORY_FALLBACK.set(key, prev);
  return false;
}

/**
 * Returns true when the action should be blocked.
 * Uses `api_abuse_events` when admin client + table exist; otherwise per-instance memory.
 */
export async function isActionRateLimited(
  admin: SupabaseClient | null,
  bucketKey: string,
  actionType: string,
  rule: RateLimitRule
): Promise<boolean> {
  const memoryKey = `${bucketKey}:${actionType}`;

  if (!admin) {
    return memoryLimited(memoryKey, rule);
  }

  const since = new Date(Date.now() - rule.windowMs).toISOString();
  const { count, error } = await admin
    .from("api_abuse_events")
    .select("id", { count: "exact", head: true })
    .eq("bucket_key", bucketKey)
    .eq("action_type", actionType)
    .gte("created_at", since);

  if (error) {
    if (/api_abuse_events|schema cache|relation/i.test(error.message)) {
      return memoryLimited(memoryKey, rule);
    }
    console.warn("[rate-limit] count failed", error.message);
    return memoryLimited(memoryKey, rule);
  }

  if ((count ?? 0) >= rule.max) {
    return true;
  }

  const { error: insertError } = await admin.from("api_abuse_events").insert({
    bucket_key: bucketKey,
    action_type: actionType,
  });

  if (insertError && /api_abuse_events|schema cache|relation/i.test(insertError.message)) {
    return memoryLimited(memoryKey, rule);
  }

  return false;
}

/** @deprecated Use {@link isActionRateLimited} — kept for unit tests */
export function isReportIpRateLimited(ip: string): boolean {
  return isListingReportRateLimited(ip);
}