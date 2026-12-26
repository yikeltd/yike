export const ELECTRONICS_CATEGORIES = [
  { id: "phone", label: "Phones & tablets" },
  { id: "laptop", label: "Laptops & computers" },
  { id: "tv_audio", label: "TVs & audio" },
  { id: "gaming", label: "Gaming" },
  { id: "appliance", label: "Home appliances" },
  { id: "accessory", label: "Accessories & parts" },
  { id: "other", label: "Other electronics" },
] as const;

export type ElectronicsCategoryId = (typeof ELECTRONICS_CATEGORIES)[number]["id"];

export const ELECTRONICS_CONDITIONS = [
  { value: "brand_new", label: "Brand new (sealed)" },
  { value: "used", label: "Used — good condition" },
  { value: "refurbished", label: "Refurbished" },
  { value: "for_parts", label: "For parts / not working" },
] as const;