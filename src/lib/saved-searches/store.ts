import { notifyActivityChanged } from "@/lib/activity-events";

export const SAVED_SEARCH_STORAGE_VERSION = 2 as const;
export const SAVED_SEARCH_V2_KEY = "yike_saved_searches_v2";

const LEGACY_KEYS = ["yike_saved_searches", "yike_saved_searches_v1"] as const;
const MAX_ITEMS = 20;

export type SavedSearchVertical = "property" | "vehicle" | "electronics" | "unknown";

export type SavedSearchRecord = {
  id: string;
  label: string;
  href: string;
  vertical: SavedSearchVertical;
  params: Record<string, string>;
  sort: string | null;
  savedAt: number;
  alertsEnabled: boolean;
  /** Local-only until server sync ships. */
  delivery: "local_only";
};

function detectVertical(pathname: string): SavedSearchVertical {
  if (pathname.startsWith("/vehicles")) return "vehicle";
  if (pathname.startsWith("/electronics")) return "electronics";
  if (pathname.startsWith("/search") || pathname.startsWith("/properties")) return "property";
  return "unknown";
}

function parseHref(href: string): { pathname: string; params: Record<string, string>; sort: string | null } {
  try {
    const url = new URL(href, "https://yike.ng");
    const params: Record<string, string> = {};
    const entries = [...url.searchParams.entries()].sort(([a], [b]) => a.localeCompare(b));
    for (const [k, v] of entries) {
      if (k === "page") continue;
      params[k] = v;
    }
    return {
      pathname: url.pathname,
      params,
      sort: params.sort ?? null,
    };
  } catch {
    return { pathname: href.split("?")[0] ?? href, params: {}, sort: null };
  }
}

export function normalizedCriteriaKey(href: string): string {
  const { pathname, params } = parseHref(href);
  const qs = Object.entries(params)
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
  return `${pathname}?${qs}`;
}

function coerceLegacyV0(raw: unknown): SavedSearchRecord[] {
  if (!Array.isArray(raw)) return [];
  const out: SavedSearchRecord[] = [];
  for (const row of raw) {
    if (!row || typeof row !== "object") continue;
    const label = typeof (row as { label?: string }).label === "string" ? (row as { label: string }).label : "Search";
    const href = typeof (row as { href?: string }).href === "string" ? (row as { href: string }).href : "";
    if (!href) continue;
    const savedAt =
      typeof (row as { savedAt?: number }).savedAt === "number"
        ? (row as { savedAt: number }).savedAt
        : Date.now();
    const parsed = parseHref(href);
    out.push({
      id: `legacy_${savedAt}_${Math.random().toString(36).slice(2, 8)}`,
      label,
      href,
      vertical: detectVertical(parsed.pathname),
      params: parsed.params,
      sort: parsed.sort,
      savedAt,
      alertsEnabled: false,
      delivery: "local_only",
    });
  }
  return out;
}

function coerceLegacyV1(raw: unknown): SavedSearchRecord[] {
  if (!Array.isArray(raw)) return [];
  const out: SavedSearchRecord[] = [];
  for (const row of raw) {
    if (!row || typeof row !== "object") continue;
    const o = row as {
      id?: string;
      title?: string;
      queryUrl?: string;
      createdAt?: string;
      alertsEnabled?: boolean;
    };
    if (!o.queryUrl) continue;
    const parsed = parseHref(o.queryUrl);
    out.push({
      id: o.id ?? `v1_${Date.now()}`,
      label: o.title ?? "Search",
      href: o.queryUrl,
      vertical: detectVertical(parsed.pathname),
      params: parsed.params,
      sort: parsed.sort,
      savedAt: o.createdAt ? Date.parse(o.createdAt) || Date.now() : Date.now(),
      alertsEnabled: Boolean(o.alertsEnabled),
      delivery: "local_only",
    });
  }
  return out;
}

function hasLocalStorage(): boolean {
  return typeof localStorage !== "undefined";
}

function readV2(): SavedSearchRecord[] {
  if (!hasLocalStorage()) return [];
  try {
    const raw = JSON.parse(localStorage.getItem(SAVED_SEARCH_V2_KEY) ?? "[]") as unknown;
    if (!Array.isArray(raw)) return [];
    return raw.filter((r) => r && typeof r === "object" && typeof (r as SavedSearchRecord).href === "string");
  } catch {
    return [];
  }
}

function writeV2(items: SavedSearchRecord[]) {
  localStorage.setItem(SAVED_SEARCH_V2_KEY, JSON.stringify(items.slice(0, MAX_ITEMS)));
}

/** Merge legacy keys into v2 once, without discarding data. */
export function migrateSavedSearchesIfNeeded(): SavedSearchRecord[] {
  if (!hasLocalStorage()) return [];
  let items = readV2();
  if (items.length > 0) return items;

  const merged = new Map<string, SavedSearchRecord>();
  for (const key of LEGACY_KEYS) {
    try {
      const raw = JSON.parse(localStorage.getItem(key) ?? "null") as unknown;
      const batch = key.endsWith("_v1") ? coerceLegacyV1(raw) : coerceLegacyV0(raw);
      for (const row of batch) {
        merged.set(normalizedCriteriaKey(row.href), row);
      }
    } catch {
      /* ignore malformed legacy */
    }
  }
  items = [...merged.values()].sort((a, b) => b.savedAt - a.savedAt);
  if (items.length > 0) {
    writeV2(items);
  }
  return items;
}

export function listSavedSearches(): SavedSearchRecord[] {
  return migrateSavedSearchesIfNeeded();
}

export function saveSavedSearch(input: {
  label: string;
  href: string;
  alertsEnabled?: boolean;
}): SavedSearchRecord[] {
  const items = migrateSavedSearchesIfNeeded();
  const parsed = parseHref(input.href);
  const canonicalHref =
    Object.keys(parsed.params).length > 0
      ? `${parsed.pathname}?${Object.entries(parsed.params)
          .map(([k, v]) => `${k}=${v}`)
          .join("&")}`
      : parsed.pathname;
  const key = normalizedCriteriaKey(canonicalHref);
  const record: SavedSearchRecord = {
    id: `ss_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    label: input.label,
    href: canonicalHref,
    vertical: detectVertical(parsed.pathname),
    params: parsed.params,
    sort: parsed.sort,
    savedAt: Date.now(),
    alertsEnabled: Boolean(input.alertsEnabled),
    delivery: "local_only",
  };
  const next = [record, ...items.filter((i) => normalizedCriteriaKey(i.href) !== key)].slice(
    0,
    MAX_ITEMS
  );
  writeV2(next);
  notifyActivityChanged();
  return next;
}

export function removeSavedSearchByHref(href: string): SavedSearchRecord[] {
  const key = normalizedCriteriaKey(href);
  const next = migrateSavedSearchesIfNeeded().filter((i) => normalizedCriteriaKey(i.href) !== key);
  writeV2(next);
  notifyActivityChanged();
  return next;
}

export function removeSavedSearchById(id: string): SavedSearchRecord[] {
  const next = migrateSavedSearchesIfNeeded().filter((i) => i.id !== id);
  writeV2(next);
  notifyActivityChanged();
  return next;
}

export function toggleSavedSearchAlert(id: string): SavedSearchRecord[] {
  const next = migrateSavedSearchesIfNeeded().map((i) =>
    i.id === id ? { ...i, alertsEnabled: !i.alertsEnabled } : i
  );
  writeV2(next);
  return next;
}

export function isHrefSaved(href: string): boolean {
  const key = normalizedCriteriaKey(href);
  return migrateSavedSearchesIfNeeded().some((i) => normalizedCriteriaKey(i.href) === key);
}