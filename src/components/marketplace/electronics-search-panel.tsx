"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";
import { ELECTRONICS_CATEGORIES, ELECTRONICS_CONDITIONS } from "@/lib/marketplace/electronics-specs";
import { NIGERIAN_STATES } from "@/lib/constants";
import { cn } from "@/lib/utils";

const controlClass =
  "min-h-11 w-full rounded-xl border border-navy/10 bg-white px-3 text-sm text-navy placeholder:text-navy/40 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25";

const BRANDS = ["", "Apple", "Samsung", "HP", "Sony", "LG", "Microsoft", "Tecno"];

export function ElectronicsSearchPanel({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const router = useRouter();
  const sp = useSearchParams();
  const [open, setOpen] = useState(defaultOpen);

  function push(updates: Record<string, string | null>) {
    const params = new URLSearchParams(sp.toString());
    params.delete("page");
    for (const [key, value] of Object.entries(updates)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    const qs = params.toString();
    router.push(qs ? `/electronics?${qs}` : "/electronics");
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="mb-2 flex w-full items-center justify-between rounded-xl border border-navy/10 bg-white px-3 py-2.5 text-sm font-semibold text-navy lg:hidden"
      >
        Filters
        <SlidersHorizontal className="h-4 w-4" aria-hidden />
      </button>
      <form
        className={cn(
          "grid gap-2 rounded-2xl border border-navy/10 bg-white p-3 shadow-sm",
          !open && "hidden lg:grid",
          open && "grid",
          "lg:grid-cols-6 lg:items-end",
        )}
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          push({
            q: String(fd.get("q") || "") || null,
            product_category: String(fd.get("product_category") || "") || null,
            brand: String(fd.get("brand") || "") || null,
            state: String(fd.get("state") || "") || null,
            city: String(fd.get("city") || "") || null,
            condition: String(fd.get("condition") || "") || null,
          });
        }}
      >
        <label className="lg:col-span-2">
          <span className="sr-only">Search</span>
          <input
            name="q"
            defaultValue={sp.get("q") ?? ""}
            placeholder="Search phones, laptops…"
            className={controlClass}
          />
        </label>
        <select
          name="product_category"
          defaultValue={sp.get("product_category") ?? ""}
          className={controlClass}
          aria-label="Category"
        >
          <option value="">All categories</option>
          {ELECTRONICS_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
        <select name="brand" defaultValue={sp.get("brand") ?? ""} className={controlClass} aria-label="Brand">
          <option value="">Any brand</option>
          {BRANDS.filter(Boolean).map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
        <select name="state" defaultValue={sp.get("state") ?? ""} className={controlClass} aria-label="State">
          <option value="">Any state</option>
          {NIGERIAN_STATES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <input
          name="city"
          defaultValue={sp.get("city") ?? ""}
          placeholder="City"
          className={controlClass}
          aria-label="City"
        />
        <select name="condition" defaultValue={sp.get("condition") ?? ""} className={controlClass} aria-label="Condition">
          <option value="">Any condition</option>
          {ELECTRONICS_CONDITIONS.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="min-h-11 rounded-xl bg-gold px-4 text-sm font-bold text-navy lg:col-span-1"
        >
          Search
        </button>
      </form>
    </div>
  );
}