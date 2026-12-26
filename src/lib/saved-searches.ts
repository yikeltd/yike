/**
 * @deprecated import from `@/lib/saved-searches/store` — re-exports for legacy callers.
 */
import {
  isHrefSaved,
  listSavedSearches,
  removeSavedSearchByHref,
  saveSavedSearch,
  type SavedSearchRecord,
} from "./saved-searches/store";

export type SavedSearch = Pick<SavedSearchRecord, "label" | "href" | "savedAt">;

export function getSavedSearches(): SavedSearch[] {
  return listSavedSearches().map((r) => ({
    label: r.label,
    href: r.href,
    savedAt: r.savedAt,
  }));
}

export function saveSearch(entry: { label: string; href: string }) {
  saveSavedSearch({ label: entry.label, href: entry.href, alertsEnabled: false });
}

export function removeSavedSearch(href: string) {
  removeSavedSearchByHref(href);
}

export function isSearchSaved(href: string): boolean {
  return isHrefSaved(href);
}

export {
  listSavedSearches,
  saveSavedSearch,
  removeSavedSearchById,
  toggleSavedSearchAlert,
  migrateSavedSearchesIfNeeded,
  normalizedCriteriaKey,
  SAVED_SEARCH_V2_KEY,
} from "./saved-searches/store";
export type { SavedSearchRecord, SavedSearchVertical } from "./saved-searches/store";