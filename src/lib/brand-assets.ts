/**
 * Canonical brand asset URLs. Bump `BRAND_ASSET_VERSION` whenever files under
 * `public/images/brand/` or generated favicons change.
 */
export const BRAND_ASSET_VERSION = "20251231-yk-force-v4";

/** UI logo (transparent 3D YK mark) — prefer these over legacy `/images/logo.webp`. */
export const BRAND_MARK_WEBP = "/images/brand/yike-mark.webp";
export const BRAND_MARK_SM_WEBP = "/images/brand/yike-mark-sm.webp";
export const BRAND_MARK_PNG = "/images/brand/yike-mark.png";

export function brandAsset(path: string): string {
  const base = path.startsWith("/") ? path : `/${path}`;
  const joiner = base.includes("?") ? "&" : "?";
  return `${base}${joiner}v=${BRAND_ASSET_VERSION}`;
}

/** Use with `next/image` — no query string (Next localPatterns). */
export function brandImagePath(path: string): string {
  return path.startsWith("/") ? path : `/${path}`;
}