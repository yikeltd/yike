import { getAreaProfiles, getAreasByProfile } from "@/constants/areaProfiles";
import { PROPERTY_CATEGORIES } from "@/constants/propertyCategories";
import type { DiscoverHub, Property } from "@/types/database";
import {
  HOTEL_PROPERTY_TYPES,
  isLandPropertyType,
} from "@/constants/listingTypes";
import { isVerifiedAgent } from "@/lib/utils";

/** Property types stored as land listings — used for SQL `in` / `not in` filters. */
export const LAND_PROPERTY_TYPE_VALUES = [
  "land",
  "land_residential",
  "land_commercial",
  "land_farm",
] as const;

const STUDENT_PROPERTY_TYPES = PROPERTY_CATEGORIES.filter(
  (c) => c.group === "student"
).map((c) => c.value);

function escapeIlike(value: string): string {
  return value.replace(/[%_\\]/g, "\\$&");
}

/** Indexed SQL OR filter for student hub (types, keywords, profile areas). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function applyStudentHubSql(query: any) {
  const orParts = [
    `property_type.in.(${STUDENT_PROPERTY_TYPES.join(",")})`,
    "title.ilike.%student%",
    "description.ilike.%student%",
    "title.ilike.%campus%",
    "description.ilike.%university%",
  ];
  for (const { city, area } of getAreasByProfile("student").slice(0, 30)) {
    const c = escapeIlike(city);
    const a = escapeIlike(area);
    orParts.push(`and(city.ilike.%${c}%,area.ilike.%${a}%)`);
  }
  return query.or(orParts.join(","));
}

/** Rent under ₦800k or listings in affordable profile zones. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function applyAffordableHubSql(query: any) {
  const orParts = ["and(listing_type.eq.rent,price.lte.800000)"];
  for (const { city, area } of getAreasByProfile("affordable").slice(0, 30)) {
    const c = escapeIlike(city);
    const a = escapeIlike(area);
    orParts.push(`and(city.ilike.%${c}%,area.ilike.%${a}%)`);
  }
  return query.or(orParts.join(","));
}

/** Legacy helper — student/affordable now have SQL prefilters. */
export function hubRequiresClientMatch(_hub?: DiscoverHub): boolean {
  return false;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function applyHubSqlFilters(query: any, hub?: DiscoverHub) {
  if (!hub) return query;

  switch (hub) {
    case "student":
      return applyStudentHubSql(query);
    case "affordable":
      return applyAffordableHubSql(query);
    case "shortlet":
      return query.eq("listing_type", "shortlet");
    case "land_sale":
      return query
        .eq("listing_type", "sale")
        .in("property_type", [...LAND_PROPERTY_TYPE_VALUES]);
    case "land_lease":
      return query
        .eq("listing_type", "lease")
        .in("property_type", [...LAND_PROPERTY_TYPE_VALUES]);
    case "buy":
      return query
        .eq("listing_type", "sale")
        .not(
          "property_type",
          "in",
          `(${LAND_PROPERTY_TYPE_VALUES.join(",")})`
        );
    case "lease":
      return query
        .eq("listing_type", "lease")
        .not(
          "property_type",
          "in",
          `(${LAND_PROPERTY_TYPE_VALUES.join(",")})`
        );
    default:
      return query;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function applyAmenitySqlFilter(query: any, amenity?: string) {
  if (!amenity) return query;
  return query.contains("extras", { amenities: [amenity] });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function applyHotelTypeSqlFilter(query: any, propertyType?: string) {
  if (propertyType !== "hotel") return query;
  return query.in("property_type", [...HOTEL_PROPERTY_TYPES]);
}

const STUDENT_TYPES = new Set(
  PROPERTY_CATEGORIES.filter((c) => c.group === "student").map((c) => c.value)
);

/** @deprecated Prefer {@link isListingVerified} for search filters and listing badges. */
export function isTrustVerified(property: Property): boolean {
  return (
    property.is_verified_listing ||
    property.yike_verified ||
    (property.agent ? isVerifiedAgent(property.agent) : false)
  );
}

/** SQL filter: Yike-verified listings only (not seller identity). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function applyVerifiedListingSqlFilter(query: any, enabled?: boolean) {
  if (!enabled) return query;
  return query.or("is_verified_listing.eq.true,yike_verified.eq.true");
}

export function matchesHub(property: Property, hub: DiscoverHub): boolean {
  if (hub === "shortlet") return property.listing_type === "shortlet";

  if (hub === "land_sale") {
    return property.listing_type === "sale" && isLandPropertyType(property.property_type);
  }

  if (hub === "land_lease") {
    return property.listing_type === "lease" && isLandPropertyType(property.property_type);
  }

  if (hub === "buy") {
    return (
      property.listing_type === "sale" &&
      !isLandPropertyType(property.property_type)
    );
  }

  if (hub === "lease") {
    return (
      property.listing_type === "lease" &&
      !isLandPropertyType(property.property_type)
    );
  }

  if (hub === "student") {
    if (STUDENT_TYPES.has(property.property_type ?? "")) return true;
    const profiles = getAreaProfiles(property.city, property.area);
    if (profiles.includes("student")) return true;
    const blob = `${property.title} ${property.description ?? ""}`.toLowerCase();
    return blob.includes("student") || blob.includes("campus") || blob.includes("university");
  }

  if (hub === "affordable") {
    if (Number(property.price) <= 800_000 && property.listing_type === "rent")
      return true;
    const profiles = getAreaProfiles(property.city, property.area);
    return profiles.includes("affordable");
  }

  return true;
}

export function hasAmenity(property: Property, amenity: string): boolean {
  return (property.extras?.amenities ?? []).includes(amenity);
}
