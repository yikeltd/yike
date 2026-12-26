/**
 * Marketplace listing façade — SSOT read/write helpers over properties + listings view.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { PropertiesFilterBuilder } from "@/lib/supabase/properties-filter-builder";
import {
  appendDiscoverableElectronicsFilters,
  appendDiscoverableVehicleFilters,
} from "@/lib/properties/public-discovery-query";
import type { ElectronicsCategoryId } from "@/lib/marketplace/electronics-specs";
import { ELECTRONICS_CATEGORIES } from "@/lib/marketplace/electronics-specs";
import { applyVerifiedListingSqlFilter } from "@/lib/hub-filters";
import type { AssetType, Property, PropertyStatus } from "@/types/database";
import type { MarketplaceListingRow } from "@/lib/search/types";
import type { VehicleCategoryId } from "@/lib/marketplace/vehicle-specs";

export type ListingIntent = "sale" | "rent" | "lease" | "shortlet";

export type VehicleListingInput = {
  title: string;
  description?: string;
  price: number;
  state: string;
  city: string;
  area?: string;
  auto_category: VehicleCategoryId;
  media_urls?: string[];
  video_url?: string | null;
  make: string;
  model: string;
  year: number;
  trim?: string | null;
  transmission?: string | null;
  fuel_type?: string | null;
  mileage?: number | null;
  vehicle_condition: string;
  vin?: string | null;
  exterior_color?: string | null;
  interior_color?: string | null;
  body_type?: string | null;
  drivetrain?: string | null;
  engine?: string | null;
  registration_status?: string | null;
  financing_available?: boolean;
  attributes?: Record<string, unknown>;
};

export function normalizeAssetType(
  value: string | null | undefined,
): AssetType {
  if (value === "VEHICLE" || value === "AUTO") return "VEHICLE";
  if (value === "ELECTRONICS") return "ELECTRONICS";
  return "PROPERTY";
}

export function normalizeListingCondition(
  value: string | null | undefined,
): string | null {
  if (!value) return null;
  const v = value.trim().toLowerCase();
  if (v === "new") return "brand_new";
  if (v === "certified") return "refurbished";
  return v;
}

export function propertyToListingRow(p: Property): MarketplaceListingRow {
  return {
    id: p.id,
    title: p.title,
    description: p.description ?? undefined,
    price: p.price,
    asset_type: normalizeAssetType(p.asset_type),
    property_category: p.property_type,
    auto_category: p.auto_category ?? null,
    condition: normalizeListingCondition(p.condition ?? p.vehicle_condition),
    verification_status: p.is_verified_listing ? "verified" : "unverified",
    state: p.state,
    city: p.city,
    images: p.media_urls,
    attributes: p.attributes ?? {},
    moderation_status: p.status,
    is_active: p.status === "approved",
    is_featured: p.is_featured,
    vendor_id: p.agent_id,
    created_at: p.created_at,
    updated_at: p.updated_at,
  };
}

export type VehicleSearchParams = {
  q?: string;
  state?: string;
  city?: string;
  auto_category?: string;
  make?: string;
  model?: string;
  min_year?: number;
  max_year?: number;
  min_price?: number;
  max_price?: number;
  transmission?: string;
  fuel_type?: string;
  condition?: string;
  body_type?: string;
  min_mileage?: number;
  max_mileage?: number;
  featured?: boolean;
  limit?: number;
  offset?: number;
  sort?: VehicleSortMode;
  usedConditionsOnly?: boolean;
  verifiedOnly?: boolean;
};

export type VehicleSortMode =
  | "newest"
  | "price_asc"
  | "price_desc"
  | "mileage"
  | "featured";

export type PaginatedVehiclesResult = {
  items: Property[];
  total: number;
};

const USED_VEHICLE_CONDITIONS = [
  "used",
  "nigerian_used",
  "foreign_used",
  "certified",
] as const;

export function normalizeVehicleSortMode(
  sort: string | undefined,
  featuredOnly: boolean
): VehicleSortMode {
  if (featuredOnly || sort === "featured") return "featured";
  if (sort === "price_asc") return "price_asc";
  if (sort === "price_desc") return "price_desc";
  if (sort === "mileage") return "mileage";
  return "newest";
}

export function vehiclePageOffset(page: number, pageSize: number): number {
  const safePage = Math.max(1, Math.floor(page) || 1);
  const safeSize = Math.min(Math.max(pageSize, 1), 48);
  return (safePage - 1) * safeSize;
}

function applyVehicleSearchFilters(
  query: PropertiesFilterBuilder,
  params: VehicleSearchParams
): PropertiesFilterBuilder {
  if (params.featured) query = query.eq("is_featured", true);
  query = applyVerifiedListingSqlFilter(query, params.verifiedOnly);
  if (params.state) query = query.ilike("state", `%${params.state}%`);
  if (params.city) query = query.ilike("city", `%${params.city}%`);
  if (params.auto_category) query = query.eq("auto_category", params.auto_category);
  if (params.make) query = query.ilike("make", `%${params.make}%`);
  if (params.model) query = query.ilike("model", `%${params.model}%`);
  if (params.min_year != null) query = query.gte("year", params.min_year);
  if (params.max_year != null) query = query.lte("year", params.max_year);
  if (params.min_price != null) query = query.gte("price", params.min_price);
  if (params.max_price != null) query = query.lte("price", params.max_price);
  if (params.transmission) query = query.eq("transmission", params.transmission);
  if (params.fuel_type) query = query.eq("fuel_type", params.fuel_type);
  if (params.usedConditionsOnly) {
    query = query.in("vehicle_condition", [...USED_VEHICLE_CONDITIONS]);
  } else if (params.condition) {
    query = query.eq("vehicle_condition", params.condition);
  }
  if (params.body_type) query = query.ilike("body_type", params.body_type);
  if (params.min_mileage != null) query = query.gte("mileage", params.min_mileage);
  if (params.max_mileage != null) query = query.lte("mileage", params.max_mileage);
  if (params.q) {
    query = query.or(
      `title.ilike.%${params.q}%,description.ilike.%${params.q}%,make.ilike.%${params.q}%,model.ilike.%${params.q}%,city.ilike.%${params.q}%`,
    );
  }
  return query;
}

function applyVehicleSort(
  query: PropertiesFilterBuilder,
  sort: VehicleSortMode
): PropertiesFilterBuilder {
  switch (sort) {
    case "price_asc":
      return query.order("price", { ascending: true });
    case "price_desc":
      return query.order("price", { ascending: false });
    case "mileage":
      return query.order("mileage", { ascending: true, nullsFirst: false });
    case "featured":
    case "newest":
    default:
      return query
        .order("is_featured", { ascending: false })
        .order("created_at", { ascending: false });
  }
}

const VEHICLE_SELECT = `
  *,
  agent:profiles!properties_agent_id_fkey (
    id, full_name, phone, whatsapp, avatar_url,
    verification_status, agent_type, role, account_type,
    verified_badge, ranking_score, is_verified_agent,
    company_name, public_slug, created_at, listing_limit
  )
`;

function vehicleApprovedFilters(query: PropertiesFilterBuilder): PropertiesFilterBuilder {
  return appendDiscoverableVehicleFilters(query);
}

type PropertiesCountResult = { count: number | null; error: { message: string } | null };
type PropertiesDataResult = { data: Property[] | null; error: { message: string } | null };

export async function queryPublicVehiclesPage(
  client: SupabaseClient,
  params: VehicleSearchParams & { page: number; pageSize: number }
): Promise<PaginatedVehiclesResult> {
  const pageSize = Math.min(Math.max(params.pageSize, 1), 48);
  const page = Math.max(1, Math.floor(params.page) || 1);
  const offset = vehiclePageOffset(page, pageSize);
  const sort = params.sort ?? "newest";

  let countQuery = vehicleApprovedFilters(
    client.from("properties").select("id", { count: "exact", head: true }) as unknown as PropertiesFilterBuilder
  );
  countQuery = applyVehicleSearchFilters(countQuery, params);

  let dataQuery = vehicleApprovedFilters(
    client.from("properties").select(VEHICLE_SELECT) as unknown as PropertiesFilterBuilder
  );
  dataQuery = applyVehicleSearchFilters(dataQuery, params);
  dataQuery = applyVehicleSort(dataQuery, sort);
  dataQuery = dataQuery.range(offset, offset + pageSize - 1);

  const [{ count, error: countError }, { data, error: dataError }] = await Promise.all([
    countQuery as unknown as Promise<PropertiesCountResult>,
    dataQuery as unknown as Promise<PropertiesDataResult>,
  ]);

  if (countError || dataError) {
    console.error("[marketplace] queryPublicVehiclesPage", countError?.message ?? dataError?.message);
    return { items: [], total: 0 };
  }

  return { items: (data ?? []) as Property[], total: count ?? 0 };
}

export async function queryPublicVehicles(
  client: SupabaseClient,
  params: VehicleSearchParams = {},
): Promise<Property[]> {
  const limit = Math.min(Math.max(params.limit ?? 24, 1), 48);
  const { items } = await queryPublicVehiclesPage(client, {
    ...params,
    page: 1,
    pageSize: limit,
    sort: params.sort ?? "newest",
  });
  return items;
}

export async function getVehicleByIdOrSlug(
  client: SupabaseClient,
  idOrSlug: string,
): Promise<Property | null> {
  const byId = await client
    .from("properties")
    .select(VEHICLE_SELECT)
    .eq("asset_type", "VEHICLE")
    .eq("id", idOrSlug)
    .maybeSingle();
  if (byId.data) return byId.data as Property;

  const bySlug = await client
    .from("properties")
    .select(VEHICLE_SELECT)
    .eq("asset_type", "VEHICLE")
    .eq("slug", idOrSlug)
    .maybeSingle();
  return (bySlug.data as Property | null) ?? null;
}

export type ElectronicsListingInput = {
  title: string;
  description: string;
  price: number;
  state: string;
  city: string;
  area?: string;
  product_category: ElectronicsCategoryId;
  brand: string;
  model: string;
  item_condition: string;
  warranty?: string | null;
  media_urls?: string[];
};

export type ElectronicsSearchParams = {
  q?: string;
  state?: string;
  city?: string;
  product_category?: string;
  brand?: string;
  condition?: string;
  min_price?: number;
  max_price?: number;
  limit?: number;
  offset?: number;
  sort?: "newest" | "price_asc" | "price_desc";
  verifiedOnly?: boolean;
};

export function buildElectronicsInsertPayload(
  sellerId: string,
  input: ElectronicsListingInput,
  status: PropertyStatus = "pending",
): Record<string, unknown> {
  const attributes = {
    vertical: "electronics",
    product_category: input.product_category,
    brand: input.brand.trim(),
    model: input.model.trim(),
    warranty: input.warranty ?? "none",
  };

  return {
    agent_id: sellerId,
    asset_type: "ELECTRONICS",
    title: input.title.trim(),
    description: input.description.trim(),
    price: input.price,
    listing_type: "sale",
    property_type: input.product_category,
    bedrooms: 0,
    bathrooms: 0,
    toilets: 0,
    payment_period: "total",
    state: input.state.trim(),
    city: input.city.trim(),
    area: (input.area ?? input.city).trim(),
    media_urls: input.media_urls ?? [],
    status,
    condition: input.item_condition,
    make: input.brand.trim(),
    model: input.model.trim(),
    attributes,
  };
}

function electronicsApprovedFilters(query: PropertiesFilterBuilder): PropertiesFilterBuilder {
  return appendDiscoverableElectronicsFilters(query) as PropertiesFilterBuilder;
}

function applyElectronicsSearchFilters(
  query: PropertiesFilterBuilder,
  params: ElectronicsSearchParams
): PropertiesFilterBuilder {
  query = applyVerifiedListingSqlFilter(query, params.verifiedOnly);
  if (params.state) query = query.ilike("state", `%${params.state}%`);
  if (params.city) query = query.ilike("city", `%${params.city}%`);
  if (params.product_category) query = query.eq("property_type", params.product_category);
  if (params.brand) query = query.ilike("make", `%${params.brand}%`);
  if (params.condition) query = query.eq("condition", params.condition);
  if (params.min_price != null) query = query.gte("price", params.min_price);
  if (params.max_price != null) query = query.lte("price", params.max_price);
  if (params.q) {
    query = query.or(
      `title.ilike.%${params.q}%,description.ilike.%${params.q}%,make.ilike.%${params.q}%,model.ilike.%${params.q}%`,
    );
  }
  return query;
}

function applyElectronicsSort(
  query: PropertiesFilterBuilder,
  sort: ElectronicsSearchParams["sort"] = "newest"
): PropertiesFilterBuilder {
  if (sort === "price_asc") return query.order("price", { ascending: true });
  if (sort === "price_desc") return query.order("price", { ascending: false });
  return query.order("created_at", { ascending: false });
}

export async function queryPublicElectronicsPage(
  client: SupabaseClient,
  params: ElectronicsSearchParams & { page: number; pageSize: number },
): Promise<PaginatedVehiclesResult> {
  const pageSize = Math.min(Math.max(params.pageSize, 1), 48);
  const page = Math.max(1, Math.floor(params.page) || 1);
  const offset = vehiclePageOffset(page, pageSize);

  let countQuery = electronicsApprovedFilters(
    client.from("properties").select("id", { count: "exact", head: true }) as unknown as PropertiesFilterBuilder
  );
  countQuery = applyElectronicsSearchFilters(countQuery, params);

  let dataQuery = electronicsApprovedFilters(
    client.from("properties").select(VEHICLE_SELECT) as unknown as PropertiesFilterBuilder
  );
  dataQuery = applyElectronicsSearchFilters(dataQuery, params);
  dataQuery = applyElectronicsSort(dataQuery, params.sort);
  dataQuery = dataQuery.range(offset, offset + pageSize - 1);

  const [{ count, error: countError }, { data, error: dataError }] = await Promise.all([
    countQuery as unknown as Promise<PropertiesCountResult>,
    dataQuery as unknown as Promise<PropertiesDataResult>,
  ]);

  if (countError || dataError) {
    console.error(
      "[marketplace] queryPublicElectronicsPage",
      countError?.message ?? dataError?.message,
    );
    return { items: [], total: 0 };
  }

  return { items: (data ?? []) as Property[], total: count ?? 0 };
}

export async function getElectronicsByIdOrSlug(
  client: SupabaseClient,
  idOrSlug: string,
): Promise<Property | null> {
  const byId = await client
    .from("properties")
    .select(VEHICLE_SELECT)
    .eq("asset_type", "ELECTRONICS")
    .eq("id", idOrSlug)
    .maybeSingle();
  if (byId.data) return byId.data as Property;

  const bySlug = await client
    .from("properties")
    .select(VEHICLE_SELECT)
    .eq("asset_type", "ELECTRONICS")
    .eq("slug", idOrSlug)
    .maybeSingle();
  return (bySlug.data as Property | null) ?? null;
}

export function parseElectronicsCreateBody(
  body: Record<string, unknown>,
): ElectronicsListingInput | null {
  const product_category = String(body.product_category ?? "").trim() as ElectronicsCategoryId;
  if (!ELECTRONICS_CATEGORIES.some((c) => c.id === product_category)) return null;
  const title = String(body.title ?? "").trim();
  const description = String(body.description ?? "").trim();
  const brand = String(body.brand ?? "").trim();
  const model = String(body.model ?? "").trim();
  const item_condition = String(body.item_condition ?? "").trim();
  const price = Number(body.price);
  const state = String(body.state ?? "").trim();
  const city = String(body.city ?? "").trim();
  if (!title || !description || !brand || !model || !item_condition || !state || !city) {
    return null;
  }
  if (!Number.isFinite(price) || price <= 0) return null;
  const media = Array.isArray(body.media_urls)
    ? body.media_urls.map(String).filter(Boolean)
    : [];
  if (media.length < 2) return null;

  return {
    title,
    description,
    price,
    state,
    city,
    area: body.area != null ? String(body.area) : city,
    product_category,
    brand,
    model,
    item_condition,
    warranty: body.warranty != null ? String(body.warranty) : null,
    media_urls: media,
  };
}

export function buildVehicleInsertPayload(
  sellerId: string,
  input: VehicleListingInput,
  status: PropertyStatus = "pending",
): Record<string, unknown> {
  const attributes = {
    ...(input.attributes ?? {}),
    vertical: "vehicle",
    auto_category: input.auto_category,
  };

  return {
    agent_id: sellerId,
    asset_type: "VEHICLE",
    title: input.title.trim(),
    description: input.description?.trim() || null,
    price: input.price,
    listing_type: "sale",
    property_type: null,
    bedrooms: 0,
    bathrooms: 0,
    toilets: 0,
    payment_period: "total",
    state: input.state.trim(),
    city: input.city.trim(),
    area: (input.area ?? input.city).trim(),
    media_urls: input.media_urls ?? [],
    video_url: input.video_url ?? null,
    status,
    auto_category: input.auto_category,
    make: input.make.trim(),
    model: input.model.trim(),
    year: input.year,
    trim: input.trim ?? null,
    transmission: input.transmission ?? null,
    fuel_type: input.fuel_type ?? null,
    mileage: input.mileage ?? null,
    vehicle_condition: input.vehicle_condition,
    vin: input.vin ?? null,
    exterior_color: input.exterior_color ?? null,
    interior_color: input.interior_color ?? null,
    body_type: input.body_type ?? null,
    drivetrain: input.drivetrain ?? null,
    engine: input.engine ?? null,
    registration_status: input.registration_status ?? null,
    financing_available: Boolean(input.financing_available),
    attributes,
  };
}
