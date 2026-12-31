export type LexListingVertical = "all" | "property" | "vehicle" | "electronics";

export function parseLexListingVertical(raw: string | undefined): LexListingVertical {
  if (raw === "vehicle") return "vehicle";
  if (raw === "electronics") return "electronics";
  if (raw === "property") return "property";
  return "all";
}

/** PostgREST filter fragments for `properties.asset_type`. */
export function lexVerticalAssetFilter(vertical: LexListingVertical): {
  eq?: string;
  or?: string;
} | null {
  if (vertical === "vehicle") return { eq: "VEHICLE" };
  if (vertical === "electronics") return { eq: "ELECTRONICS" };
  if (vertical === "property") return { or: "asset_type.eq.PROPERTY,asset_type.is.null" };
  return null;
}