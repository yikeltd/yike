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
import type { BrowseSearchPayload } from "@/components/search/browse-listings-block";
import { cn } from "@/lib/utils";

const PROPERTY_CHIPS = [
  { value: "", label: "All" },
  { value: "houses", label: "Houses" },
  { value: "apartments", label: "Apartments" },
  { value: "land", label: "Land" },
  { value: "commercial", label: "Commercial" },
] as const;

type ChipValue = (typeof PROPERTY_CHIPS)[number]["value"];

function chipToParams(chip: ChipValue, params: URLSearchParams) {
  if (chip === "land") {
    params.set("hub", "land_sale");
    return;
  }
  if (chip === "houses") {
    params.set("type", "sale");
    params.set("property_type", "detached_duplex");
    return;
  }
  if (chip === "apartments") {
    params.set("type", "sale");
    params.set("property_type", "flat_2");
    return;
  }
  if (chip === "commercial") {
    params.set("property_type", "shop");
    return;
  }
}

type Props = {
  onSearch: (payload: BrowseSearchPayload) => void;
  initial?: {
    state?: string;
    city?: string;
    budgetValue?: string;
    chip?: ChipValue;
  };
  className?: string;
};

export function HomeDesktopPropertySearch({
  onSearch,
  initial,
  className,
}: Props) {
  const [chip, setChip] = useState<ChipValue>(initial?.chip ?? "");
  const [state, setState] = useState(initial?.state ?? "");
  const [city, setCity] = useState(initial?.city ?? "");
  const [budget, setBudget] = useState(initial?.budgetValue ?? "");

  const stateOptions = useMemo(() => buildStateSelectOptions(), []);
  const cityOptions = useMemo(
    () => buildCitySelectOptions(state || undefined),
    [state],
  );
  const budgetOptions = useMemo(() => buildBudgetSelectOptions("sale"), []);

  function submit() {
    const params = new URLSearchParams();
    chipToParams(chip, params);
    if (state) params.set("state", state);
    if (city) params.set("city", city);
    if (budget) {
      const { min, max } = budgetParamsFromValue(budget);
      if (min) params.set("min", min);
      if (max) params.set("max", max);
    }

    const chipLabel = PROPERTY_CHIPS.find((c) => c.value === chip)?.label;
    const labelParts = [
      chipLabel && chipLabel !== "All" ? chipLabel : "Properties",
      city || state || undefined,
    ].filter(Boolean);

    onSearch({
      params,
      label: labelParts.join(" · ") || "Search properties",
    });
  }

  return (
    <div
      className={cn(
        "yike-search-shell rounded-2xl border border-white/14 bg-[#031B4E]/92 p-3 shadow-search ring-1 ring-white/12 backdrop-blur-sm",
        className,
      )}
    >
      <div className="mb-2.5 flex flex-wrap gap-2 lg:justify-start">
        {PROPERTY_CHIPS.map((item) => {
          const active = chip === item.value;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => setChip(item.value)}
              className={cn(
                "pressable rounded-full px-3 py-1.5 text-[11px] font-bold transition-all duration-200 sm:px-4 sm:text-xs",
                active
                  ? "bg-gold text-navy shadow-glow-gold"
                  : "border border-white/14 bg-white/[0.06] text-white/78 hover:bg-white/[0.1] hover:text-white",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-[repeat(3,minmax(0,1fr))_auto] lg:items-end xl:gap-3.5">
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
        />
        <ThemedSelect
          value={budget}
          onChange={setBudget}
          options={budgetOptions}
          placeholder="Budget"
          ariaLabel="Budget"
          variant="hero"
          compactLabel
        />
        <button
          type="button"
          onClick={submit}
          className="pressable yike-btn-accent col-span-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gold px-5 text-sm font-bold text-navy sm:col-span-1 lg:col-auto lg:h-12 lg:min-w-[3.5rem]"
          aria-label="Search properties"
        >
          <Search className="h-4 w-4" strokeWidth={2.5} aria-hidden />
        </button>
      </div>
    </div>
  );
}