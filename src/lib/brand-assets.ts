/**
 * Bump when favicons / logo files under public/ change so browsers and the SW
 * pick up new artwork without a stale tab icon.
 */
export const BRAND_ASSET_VERSION = "20251231-yk3d";

export function brandAsset(path: string): string {
  const base = path.startsWith("/") ? path : `/${path}`;
  const joiner = base.includes("?") ? "&" : "?";
  return `${base}${joiner}v=${BRAND_ASSET_VERSION}`;
}

/** Use with `next/image` — query strings are not allowed on local src without extra config. */
export function brandImagePath(path: string): string {
  return path.startsWith("/") ? path : `/${path}`;
}