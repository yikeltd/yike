import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createAdminClient } from "@/lib/supabase/admin";
import type { DiscoverHub, Property } from "@/types/database";
import {
  getMockPropertyById,
  getMockFeatured,
  getMockVerified,
  getRelatedMockListings,
  isDemoProperty,
  MOCK_LISTINGS,
} from "@/lib/mock-listings";
import { mergeQueryIntoParams } from "@/lib/location-search";
import { propertyTypeLabel } from "@/lib/utils";
import { sortPropertiesByMarketRank, isFeaturedActive } from "@/lib/agent-tiers";
import { matchesLocationIntent } from "@/lib/search-relevance";
import { isUuidParam, buildPropertySlugBase } from "@/lib/property-slugs";

import {
  applyAmenitySqlFilter,
  applyHotelTypeSqlFilter,
  applyHubSqlFilters,
  applyVerifiedListingSqlFilter,
} from "@/lib/hub-filters";
import {
  appendActiveFeaturedFilter,
  appendDiscoverablePropertyFilters,
} from "@/lib/properties/public-discovery-query";
import {
  type PropertySearchParams,
  propertySearchNeedsClientPass,
} from "@/lib/property-search";
import { isProductionEnv } from "@/lib/env";

export type { PropertySearchParams } from "@/lib/property-search";
export { propertySearchNeedsClientPass } from "@/lib/property-search";

const PUBLIC_SELECT = `
  *,
  agent:profiles!properties_agent_id_fkey (
    id, full_name, phone, whatsapp, avatar_url,
    verification_status, agent_type, role,
    verified_badge, ranking_score, listing_limit,
    availability_status, performance_score, last_activity_at,
    is_verified_agent, verification_level, is_responsive, response_rate
  )
`;

function canUseMockListings() {
  return !isProductionEnv();
}

function mergeSearchParams(params: PropertySearchParams): PropertySearchParams {
  return params.q ? mergeQueryIntoParams(params, params.q) : params;
}

const PROPERTY_SCAN_BATCH = 100;

/** Location intent refinement — SQL uses ilike; this applies bidirectional partial rules. */
function applyLocationIntentFilter(
  rows: Property[],
  merged: PropertySearchParams
): Property[] {
  if (!propertySearchNeedsClientPass(merged)) return rows;
  return rows.filter((p) => matchesLocationIntent(p, merged));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function appendScalarPropertyFilters(query: any, merged: PropertySearchParams, featuredOnly: boolean) {
  let q = appendDiscoverablePropertyFilters(query);
  q = appendActiveFeaturedFilter(q, featuredOnly);
  if (merged.listing_type) q = q.eq("listing_type", merged.listing_type);
  if (merged.state) q = q.ilike("state", `%${merged.state}%`);
  if (merged.city) q = q.ilike("city", `%${merged.city}%`);
  if (merged.area) q = q.ilike("area", `%${merged.area}%`);
  if (merged.bedrooms) q = q.gte("bedrooms", merged.bedrooms);
  if (merged.bathrooms) q = q.gte("bathrooms", merged.bathrooms);
  q = applyVerifiedListingSqlFilter(q, merged.verified_only);
  if (merged.property_type && merged.property_type !== "hotel") {
    q = q.eq("property_type", merged.property_type);
  }
  q = applyHotelTypeSqlFilter(q, merged.property_type);
  if (merged.min_price) q = q.gte("price", merged.min_price);
  if (merged.max_price) q = q.lte("price", merged.max_price);
  if (merged.q) {
    q = q.or(
      `title.ilike.%${merged.q}%,area.ilike.%${merged.q}%,city.ilike.%${merged.q}%,description.ilike.%${merged.q}%`
    );
  }
  q = applyHubSqlFilters(q, merged.hub);
  q = applyAmenitySqlFilter(q, merged.amenity);
  return q;
}

async function collectLocationRefinedProperties(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  merged: PropertySearchParams,
  featuredOnly: boolean
): Promise<Property[]> {
  const matched: Property[] = [];
  let offset = 0;

  while (true) {
    let dataQuery = supabase
      .from("properties")
      .select(PUBLIC_SELECT)
      .order("created_at", { ascending: false })
      .range(offset, offset + PROPERTY_SCAN_BATCH - 1);

    dataQuery = appendScalarPropertyFilters(dataQuery, merged, featuredOnly);

    const { data, error } = await dataQuery;
    if (error) {
      console.error("[properties] collectLocationRefinedProperties", error.message);
      break;
    }

    const batch = (data ?? []) as Property[];
    matched.push(...applyLocationIntentFilter(batch, merged));

    if (batch.length < PROPERTY_SCAN_BATCH) break;
    offset += PROPERTY_SCAN_BATCH;
  }

  return matched;
}

async function queryPublicPropertiesRows(
  params: PropertySearchParams = {},
  limit = 24
): Promise<Property[]> {
  const merged = mergeSearchParams(params);

  if (!isSupabaseConfigured()) {
    return [];
  }
  const supabase = await createClient();
  if (!supabase) return [];

  if (propertySearchNeedsClientPass(merged)) {
    const rows = await collectLocationRefinedProperties(
      supabase,
      merged,
      Boolean(params.featured)
    );
    return sortPropertiesByMarketRank(rows, merged).slice(0, limit);
  }

  let query = supabase
    .from("properties")
    .select(PUBLIC_SELECT)
    .order("created_at", { ascending: false })
    .limit(Math.min(Math.max(limit + 12, limit * 2), 60));

  query = appendScalarPropertyFilters(query, merged, Boolean(params.featured));

  const { data } = await query;
  const rows = (data ?? []) as Property[];
  return sortPropertiesByMarketRank(rows, merged).slice(0, limit);
}

/** Strict query — never injects unrelated demo listings when filters are active. */
export async function getPublicPropertiesStrict(
  params: PropertySearchParams = {},
  limit = 24
): Promise<Property[]> {
  return queryPublicPropertiesRows(params, limit);
}

export async function getPublicProperties(
  params: PropertySearchParams = {},
  limit = 24
): Promise<Property[]> {
  return queryPublicPropertiesRows(params, limit);
}

export type PaginatedPropertiesResult = {
  items: Property[];
  total: number;
};

/** Database-backed pagination; student/affordable hubs scan full inventory in batches. */
export async function getPublicPropertiesPaginated(
  params: PropertySearchParams = {},
  page = 1,
  pageSize = 24
): Promise<PaginatedPropertiesResult> {
  const merged = mergeSearchParams(params);
  const safePage = Math.max(1, Math.floor(page) || 1);
  const safeSize = Math.min(Math.max(pageSize, 1), 48);
  const featuredOnly = Boolean(params.featured);

  if (!isSupabaseConfigured()) {
    return { items: [], total: 0 };
  }
  const supabase = await createClient();
  if (!supabase) return { items: [], total: 0 };

  if (propertySearchNeedsClientPass(merged)) {
    const rows = await collectLocationRefinedProperties(supabase, merged, featuredOnly);
    const total = rows.length;
    const offset = (safePage - 1) * safeSize;
    return { items: rows.slice(offset, offset + safeSize), total };
  }

  const offset = (safePage - 1) * safeSize;

  let countQuery = supabase.from("properties").select("id", { count: "exact", head: true });
  let dataQuery = supabase
    .from("properties")
    .select(PUBLIC_SELECT)
    .order("created_at", { ascending: false })
    .range(offset, offset + safeSize - 1);

  countQuery = appendScalarPropertyFilters(countQuery, merged, featuredOnly);
  dataQuery = appendScalarPropertyFilters(dataQuery, merged, featuredOnly);

  const [{ count, error: countError }, { data, error: dataError }] = await Promise.all([
    countQuery,
    dataQuery,
  ]);

  if (countError || dataError) {
    console.error("[properties] getPublicPropertiesPaginated", countError?.message ?? dataError?.message);
    return { items: [], total: 0 };
  }

  const rows = (data ?? []) as Property[];

  return { items: rows, total: count ?? rows.length };
}

export async function getApprovedPropertyIds(limit = 200): Promise<string[]> {
  if (!isSupabaseConfigured()) {
    if (!canUseMockListings()) return [];
    return MOCK_LISTINGS.map((p) => p.id).slice(0, limit);
  }
  const supabase = await createClient();
  if (!supabase) {
    return [];
  }
  const { data } = await supabase
    .from("properties")
    .select("id")
    .eq("status", "approved")
    .gt("expires_at", new Date().toISOString())
    .order("updated_at", { ascending: false })
    .limit(limit);
  const ids = (data ?? []).map((r) => r.id as string);
  if (ids.length > 0) return ids;
  return [];
}

export async function getFeaturedProperties(limit = 8): Promise<Property[]> {
  if (!isSupabaseConfigured()) {
    return canUseMockListings() ? getMockFeatured(limit) : [];
  }
  const rows = await getPublicProperties({ featured: true }, limit);
  return rows;
}

export async function getVerifiedListings(limit = 8): Promise<Property[]> {
  if (!isSupabaseConfigured()) {
    return canUseMockListings() ? getMockVerified(limit) : [];
  }
  const supabase = await createClient();
  if (!supabase) return [];
  let query = supabase
    .from("properties")
    .select(PUBLIC_SELECT)
    .order("created_at", { ascending: false })
    .limit(limit);
  query = appendDiscoverablePropertyFilters(query);
  query = applyVerifiedListingSqlFilter(query, true);
  const { data } = await query;
  return (data ?? []) as Property[];
}

export async function getHubListings(
  hub: DiscoverHub,
  limit = 8
): Promise<Property[]> {
  const { getMockByHub } = await import("@/lib/mock-listings");
  if (!isSupabaseConfigured()) {
    return canUseMockListings() ? getMockByHub(hub, limit) : [];
  }
  const rows = await getPublicProperties({ hub }, limit);
  return rows;
}

export async function getPropertyById(id: string): Promise<Property | null> {
  if (isDemoProperty(id)) {
    return canUseMockListings() ? getMockPropertyById(id) : null;
  }

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    if (supabase) {
      const { data } = await supabase
        .from("properties")
        .select(PUBLIC_SELECT)
        .eq("id", id)
        .single();
      if (data) return data as Property;
    }
  }

  return isSupabaseConfigured() || !canUseMockListings()
    ? null
    : getMockPropertyById(id);
}

export async function getPropertyBySlug(slug: string): Promise<Property | null> {
  if (isDemoProperty(slug)) {
    return canUseMockListings() ? getMockPropertyById(slug) : null;
  }

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    if (supabase) {
      const { data } = await supabase
        .from("properties")
        .select(PUBLIC_SELECT)
        .eq("slug", slug)
        .single();
      if (data) return data as Property;
    }
  }

  if (isSupabaseConfigured() || !canUseMockListings()) return null;

  const mock = MOCK_LISTINGS.find(
    (p) =>
      p.slug === slug ||
      buildPropertySlugBase(p) === slug ||
      p.id === slug
  );
  return mock ?? null;
}

export type PropertyRouteResult = {
  property: Property | null;
  /** Permanent redirect when UUID resolves to a slug URL */
  redirectTo?: string;
};

export async function resolvePropertyRoute(
  param: string
): Promise<PropertyRouteResult> {
  if (isUuidParam(param)) {
    const property = await getPropertyById(param);
    if (!property) return { property: null };
    const slug = property.slug ?? propertyPublicSlugFromProperty(property);
    if (slug && slug !== param) {
      return { property, redirectTo: `/properties/${slug}` };
    }
    return { property };
  }

  const bySlug = await getPropertyBySlug(param);
  if (bySlug) return { property: bySlug };

  if (isDemoProperty(param)) {
    return {
      property: canUseMockListings() ? getMockPropertyById(param) : null,
    };
  }

  return { property: null };
}

function propertyPublicSlugFromProperty(property: Property): string {
  if (property.slug) return property.slug;
  return property.id;
}

export async function getApprovedPropertySlugs(
  limit = 200
): Promise<{ id: string; slug: string | null }[]> {
  if (!isSupabaseConfigured()) {
    if (!canUseMockListings()) return [];
    return MOCK_LISTINGS.slice(0, limit).map((p) => ({
      id: p.id,
      slug: p.slug,
    }));
  }
  const supabase = await createClient();
  if (!supabase) {
    return [];
  }
  const { data } = await supabase
    .from("properties")
    .select("id, slug")
    .eq("status", "approved")
    .gt("expires_at", new Date().toISOString())
    .order("updated_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as { id: string; slug: string | null }[];
}

export type RelatedSection = {
  title: string;
  subtitle?: string;
  properties: Property[];
};

export async function getRelatedProperties(
  property: Property,
  limit = 6
): Promise<Property[]> {
  if (isDemoProperty(property.id)) {
    return canUseMockListings() ? getRelatedMockListings(property, limit) : [];
  }

  if (!isSupabaseConfigured()) {
    return canUseMockListings() ? getRelatedMockListings(property, limit) : [];
  }

  const supabase = await createClient();
  if (!supabase) return [];

  const { data: areaData } = await supabase
    .from("properties")
    .select(PUBLIC_SELECT)
    .eq("status", "approved")
    .eq("city", property.city)
    .eq("area", property.area)
    .neq("id", property.id)
    .gt("expires_at", new Date().toISOString())
    .limit(limit);

  const areaMatches = (areaData ?? []) as Property[];
  if (areaMatches.length >= limit) return areaMatches;

  const { data: cityData } = await supabase
    .from("properties")
    .select(PUBLIC_SELECT)
    .eq("status", "approved")
    .eq("city", property.city)
    .neq("id", property.id)
    .gt("expires_at", new Date().toISOString())
    .limit(limit);

  const cityMatches = (cityData ?? []) as Property[];
  const seen = new Set<string>([property.id]);
  const out: Property[] = [];
  for (const p of [...areaMatches, ...cityMatches]) {
    if (!seen.has(p.id)) {
      seen.add(p.id);
      out.push(p);
    }
    if (out.length >= limit) break;
  }

  return out;
}

async function fetchRelatedPool(
  property: Property,
  limit: number
): Promise<Property[]> {
  if (isDemoProperty(property.id) || !isSupabaseConfigured()) {
    return canUseMockListings() ? getRelatedMockListings(property, limit * 3) : [];
  }
  const supabase = await createClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("properties")
    .select(PUBLIC_SELECT)
    .eq("status", "approved")
    .eq("city", property.city)
    .neq("id", property.id)
    .gt("expires_at", new Date().toISOString())
    .limit(limit * 4);

  const rows = (data ?? []) as Property[];
  return rows;
}

function priceBand(price: number, pct = 0.35) {
  return {
    min: Math.max(0, price * (1 - pct)),
    max: price * (1 + pct),
  };
}

/** Smart recommendation rails for listing detail — increases session depth. */
export async function getRelatedSections(
  property: Property
): Promise<RelatedSection[]> {
  const pool = await fetchRelatedPool(property, 18);
  const price = Number(property.price);
  const band = priceBand(price);
  const seen = new Set<string>([property.id]);
  const take = (rows: Property[], n: number) => {
    const out: Property[] = [];
    for (const p of rows) {
      if (seen.has(p.id)) continue;
      seen.add(p.id);
      out.push(p);
      if (out.length >= n) break;
    }
    return out;
  };

  const sameArea = take(
    pool.filter((p) => p.area === property.area),
    4
  );
  const sameType = take(
    pool.filter((p) => p.property_type === property.property_type),
    4
  );
  const samePrice = take(
    pool.filter((p) => {
      const pPrice = Number(p.price);
      return pPrice >= band.min && pPrice <= band.max;
    }),
    4
  );
  const sameListingType = take(
    pool.filter((p) => p.listing_type === property.listing_type),
    4
  );

  const sections: RelatedSection[] = [];

  if (sameArea.length > 0) {
    sections.push({
      title: "More in this neighborhood",
      subtitle: `${property.area}, ${property.city}`,
      properties: sameArea,
    });
  }
  if (sameType.length > 0) {
    sections.push({
      title: `Similar ${propertyTypeLabel(property.property_type).toLowerCase()}s`,
      subtitle: property.city,
      properties: sameType,
    });
  }
  if (samePrice.length > 0 && price > 0) {
    sections.push({
      title: "Similar price range",
      subtitle: "Around what you're viewing",
      properties: samePrice,
    });
  }
  if (sameListingType.length > 0) {
    sections.push({
      title: `More ${property.listing_type} listings`,
      subtitle: property.city,
      properties: sameListingType,
    });
  }

  if (sections.length === 0) {
    const fallback = await getRelatedProperties(property, 6);
    if (fallback.length > 0) {
      sections.push({
        title: "More homes nearby",
        subtitle: `${property.area}, ${property.city}`,
        properties: fallback,
      });
    }
  }

  return sections;
}

export async function incrementPropertyViews(id: string) {
  if (isDemoProperty(id) || !isSupabaseConfigured()) return;
  try {
    const admin = createAdminClient();
    await admin.rpc("increment_property_views", { property_id: id });
  } catch (error) {
    console.warn("[properties] view increment skipped", (error as Error).message);
  }
}

export function parseSearchParams(
  searchParams: Record<string, string | string[] | undefined>
): PropertySearchParams {
  const get = (key: string) => {
    const v = searchParams[key];
    return typeof v === "string" ? v : undefined;
  };
  return {
    listing_type: get("type") ?? get("listingType"),
    state: get("state"),
    city: get("city"),
    area: get("area"),
    min_price: get("min") ? Number(get("min")) : undefined,
    max_price: get("max") ? Number(get("max")) : undefined,
    bedrooms: get("beds") ? Number(get("beds")) : undefined,
    bathrooms: get("baths") ? Number(get("baths")) : undefined,
    property_type: get("property_type") ?? get("propertyType"),
    q: get("q"),
    featured: get("featured") === "1",
    verified_only: get("verified") === "1",
    hub: get("hub") as DiscoverHub | undefined,
    amenity: get("amenity"),
  };
}

/** Total demo listings count — for empty-state messaging */
export function getDemoListingCount() {
  return MOCK_LISTINGS.length;
}
