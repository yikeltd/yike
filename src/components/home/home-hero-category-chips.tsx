"use client";

import { cn } from "@/lib/utils";
import type { HomeHeroVertical } from "@/components/home/home-hero-vertical-selector";

const VEHICLE_CHIPS = [
  { value: "", label: "All" },
  { value: "car", label: "Cars" },
  { value: "suv", label: "SUVs" },
  { value: "truck", label: "Trucks" },
] as const;

const PROPERTY_CHIPS = [
  { value: "", label: "All" },
  { value: "houses", label: "Houses" },
  { value: "apartments", label: "Apartments" },
  { value: "land", label: "Land" },
  { value: "commercial", label: "Commercial" },
] as const;

const ELECTRONICS_CHIPS = [
  { value: "", label: "All" },
  { value: "phone", label: "Phones" },
  { value: "laptop", label: "Laptops" },
  { value: "tv_audio", label: "TVs" },
  { value: "gaming", label: "Gaming" },
] as const;

type Props = {
  vertical: HomeHeroVertical;
  value: string;
  onChange: (value: string) => void;
  className?: string;
};

export function HomeHeroCategoryChips({
  vertical,
  value,
  onChange,
  className,
}: Props) {
  const chips =
    vertical === "vehicle"
      ? VEHICLE_CHIPS
      : vertical === "property"
        ? PROPERTY_CHIPS
        : ELECTRONICS_CHIPS;

  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {chips.map((chip) => {
        const active = value === chip.value;
        return (
          <button
            key={chip.label}
            type="button"
            onClick={() => onChange(chip.value)}
            className={cn(
              "pressable rounded-full px-3 py-1.5 text-[11px] font-bold transition-all",
              active
                ? "bg-gold text-navy shadow-glow-gold"
                : "border border-navy/10 bg-white text-navy/70 hover:border-gold/40 hover:text-navy",
            )}
          >
            {chip.label}
          </button>
        );
      })}
    </div>
  );
}

export function vehicleChipSearchParams(chip: string): URLSearchParams {
  const params = new URLSearchParams();
  if (chip) params.set("category", chip);
  return params;
}

export function propertyChipSearchParams(chip: string): URLSearchParams {
  const params = new URLSearchParams();
  if (chip === "land") params.set("hub", "land_sale");
  else if (chip === "houses") {
    params.set("type", "sale");
    params.set("property_type", "detached_duplex");
  } else if (chip === "apartments") {
    params.set("type", "sale");
    params.set("property_type", "flat_2");
  } else if (chip === "commercial") params.set("property_type", "shop");
  return params;
}

export function electronicsChipSearchParams(chip: string): URLSearchParams {
  const params = new URLSearchParams();
  if (chip) params.set("product_category", chip);
  return params;
}