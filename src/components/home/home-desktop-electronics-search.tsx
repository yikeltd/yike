"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { ThemedSelect } from "@/components/ui/themed-select";
import {
  buildCitySelectOptions,
  buildStateSelectOptions,
} from "@/lib/search-dropdown-options";
import {
  budgetParamsFromValue,
  buildBudgetSelectOptions,
} from "@/lib/budget-ranges";
import { getStateForCity } from "@/lib/constants";
import { ELECTRONICS_CATEGORIES } from "@/lib/marketplace/electronics-specs";
import type { BrowseSearchPayload } from "@/components/search/browse-listings-block";
import { cn } from "@/lib/utils";

const CATEGORY_CHIPS = [
  { value: "", label: "All" },
  ...ELECTRONICS_CATEGORIES.filter((c) =>
    ["phone", "laptop", "tv_audio", "gaming", "appliance"].includes(c.id),
  ).map((c) => ({ value: c.id, label: c.label.split(" ")[0] ?? c.label })),
];

const BRAND_OPTIONS = [
  { value: "", label: "Any brand" },
  { value: "Apple", label: "Apple" },
  { value: "Samsung", label: "Samsung" },
  { value: "HP", label: "HP" },
  { value: "Sony", label: "Sony" },
  { value: "LG", label: "LG" },
  { value: "Microsoft", label: "Microsoft" },
  { value: "Tecno", label: "Tecno" },
];

type Props = {
  onSearch: (payload: BrowseSearchPayload) => void;
  initial?: {
    state?: string;
    city?: string;
    brand?: string;
    budgetValue?: string;
    product_category?: string;
  };
  className?: string;
  disabled?: boolean;
};

export function HomeDesktopElectronicsSearch({
  onSearch,
  initial,
  className,
  disabled = false,
}: Props) {
  const [productCategory, setProductCategory] = useState(
    initial?.product_category ?? "",
  );
  const [state, setState] = useState(initial?.state ?? "");
  const [city, setCity] = useState(initial?.city ?? "");
  const [brand, setBrand] = useState(initial?.brand ?? "");
  const [budget, setBudget] = useState(initial?.budgetValue ?? "");

  const stateOptions = useMemo(() => buildStateSelectOptions(), []);
  const cityOptions = useMemo(
    () => buildCitySelectOptions(state || undefined),
    [state],
  );
  const budgetOptions = useMemo(() => buildBudgetSelectOptions("sale"), []);

  function submit() {
    if (disabled) return;
    const params = new URLSearchParams();
    if (productCategory) params.set("product_category", productCategory);
    if (state) params.set("state", state);
    if (city) params.set("city", city);
    if (brand) params.set("brand", brand);
    if (budget) {
      const { min, max } = budgetParamsFromValue(budget);
      if (min) params.set("min_price", min);
      if (max) params.set("max_price", max);
    }

    const chipLabel = CATEGORY_CHIPS.find((c) => c.value === productCategory)?.label;
    const labelParts = [
      brand || (chipLabel && chipLabel !== "All" ? chipLabel : "Electronics"),
      city || state || undefined,
    ].filter(Boolean);

    onSearch({
      params,
      label: labelParts.join(" · ") || "Search electronics",
    });
  }

  return (
    <div
      className={cn(
        "yike-search-shell rounded-2xl border border-white/14 bg-[#031B4E]/92 p-3 shadow-search ring-1 ring-white/12 backdrop-blur-sm",
        disabled && "opacity-80",
        className,
      )}
    >
      <div className="mb-2.5 flex flex-wrap gap-2 lg:justify-start">
        {CATEGORY_CHIPS.map((chip) => {
          const active = productCategory === chip.value;
          return (
            <button
              key={chip.label}
              type="button"
              disabled={disabled}
              onClick={() => setProductCategory(chip.value)}
              className={cn(
                "pressable rounded-full px-3 py-1.5 text-[11px] font-bold transition-all duration-200 sm:px-4 sm:text-xs",
                active
                  ? "bg-gold text-navy shadow-glow-gold"
                  : "border border-white/14 bg-white/[0.06] text-white/78 hover:bg-white/[0.1] hover:text-white",
                disabled && "pointer-events-none",
              )}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto] lg:items-end xl:gap-3.5">
        <ThemedSelect
          value={state}
          onChange={(value) => {
            setState(value);
            setCity("");
          }}
          options={stateOptions}
          placeholder="State"
          ariaLabel="State"
          variant="hero"
          disabled={disabled}
        />
        <ThemedSelect
          value={city}
          onChange={(value) => {
            setCity(value);
            const inferred = value ? getStateForCity(value) : "";
            if (inferred) setState(inferred);
          }}
          options={cityOptions}
          placeholder="City"
          ariaLabel="City"
          variant="hero"
          disabled={disabled}
        />
        <ThemedSelect
          value={brand}
          onChange={setBrand}
          options={BRAND_OPTIONS}
          placeholder="Brand"
          ariaLabel="Brand"
          variant="hero"
          disabled={disabled}
        />
        <ThemedSelect
          value={budget}
          onChange={setBudget}
          options={budgetOptions}
          placeholder="Budget"
          ariaLabel="Budget"
          variant="hero"
          compactLabel
          disabled={disabled}
        />
        <button
          type="button"
          onClick={submit}
          disabled={disabled}
          className="pressable yike-btn-accent col-span-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gold px-5 text-sm font-bold text-navy sm:col-span-1 lg:col-auto lg:h-12 lg:min-w-[3.5rem] disabled:cursor-not-allowed disabled:opacity-60"
          aria-label="Search electronics"
        >
          <Search className="h-4 w-4" strokeWidth={2.5} aria-hidden />
        </button>
      </div>
    </div>
  );
}