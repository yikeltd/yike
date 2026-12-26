const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 12;

const buckets = new Map<string, number[]>();

function prune(ts: number[], now: number) {
  return ts.filter((t) => now - t < WINDOW_MS);
}

/** Best-effort in-memory abuse guard (per server instance). */
export function isListingReportRateLimited(clientKey: string): boolean {
  const key = clientKey.trim() || "unknown";
  const now = Date.now();
  const prev = prune(buckets.get(key) ?? [], now);
  if (prev.length >= MAX_PER_WINDOW) {
    buckets.set(key, prev);
    return true;
  }
  prev.push(now);
  buckets.set(key, prev);
  return false;
}

export function clientIpFromRequest(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}