import type { PropertySearchParams } from "@/lib/property-search";
import type { PropertiesFilterBuilder } from "@/lib/supabase/properties-filter-builder";

/** Mirrors {@link isListingDiscoverable} for Supabase/PostgREST filters. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function appendDiscoverablePropertyFilters(query: any, nowIso?: string) {
  const now = nowIso ?? new Date().toISOString();
  const q = query
    .eq("status", "approved")
    .gt("expires_at", now)
    .or("asset_type.eq.PROPERTY,asset_type.is.null")
    .or(
      "moderation_state.is.null,moderation_state.neq.under_investigation,moderation_state.neq.rejected"
    )
    .or("availability_status.is.null,availability_status.eq.available");
  return q;
}

/** Active featured slot (respects featured_until). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function appendActiveFeaturedFilter(query: any, featuredOnly: boolean, nowIso?: string) {
  if (!featuredOnly) return query;
  const now = nowIso ?? new Date().toISOString();
  return query
    .eq("is_featured", true)
    .or(`featured_until.is.null,featured_until.gt.${now}`);
}

/** Stricter location match aligned with {@link matchesLocationIntent} when filters are present. */
export function locationIntentNeedsRefinement(params: PropertySearchParams): boolean {
  return Boolean(params.state || params.city || params.area);
}

/** Public electronics listings share discoverability rules on `properties`. */
export function appendDiscoverableElectronicsFilters(
  query: PropertiesFilterBuilder,
  nowIso?: string
): PropertiesFilterBuilder {
  const now = nowIso ?? new Date().toISOString();
  return query
    .eq("asset_type", "ELECTRONICS")
    .eq("status", "approved")
    .gt("expires_at", now)
    .or(
      "moderation_state.is.null,moderation_state.neq.under_investigation,moderation_state.neq.rejected"
    )
    .or("availability_status.is.null,availability_status.eq.available");
}

export function appendDiscoverableVehicleFilters(
  query: PropertiesFilterBuilder,
  nowIso?: string
): PropertiesFilterBuilder {
  const now = nowIso ?? new Date().toISOString();
  return query
    .eq("asset_type", "VEHICLE")
    .eq("status", "approved")
    .gt("expires_at", now)
    .or(
      "moderation_state.is.null,moderation_state.neq.under_investigation,moderation_state.neq.rejected"
    )
    .or("availability_status.is.null,availability_status.eq.available");
}