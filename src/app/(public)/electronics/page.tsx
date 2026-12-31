import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isLaunchFeatureVisible } from "@/lib/launch-mode";
import { queryPublicElectronicsPage } from "@/lib/marketplace/listings";
import { PropertyCard } from "@/components/property/property-card";
import { BROWSE_GRID_CLASS } from "@/lib/marketplace/browse-grid";
import { MARKETPLACE_VERTICALS } from "@/lib/marketplace/verticals";
import { cn } from "@/lib/utils";
import { SITE_NAME, SITE_URL } from "@/lib/constants";
import {
  DiscoveryEmptyPanel,
} from "@/components/marketplace/experience";
import { MarketplaceCategoryHeader } from "@/components/marketplace/category-header";
import { ElectronicsSearchPanel } from "@/components/marketplace/electronics-search-panel";
import { canUseEmptyInventoryFixtures } from "@/lib/demo-ui-fixtures";
import { getMarketplace45Electronics } from "@/lib/marketplace-45-ui-fixtures";

const vertical = MARKETPLACE_VERTICALS.find((v) => v.id === "electronics");

export const metadata: Metadata = {
  title: "Electronics",
  description: `Phones, laptops and gadgets for sale across Nigeria on ${SITE_NAME}.`,
  alternates: { canonical: `${SITE_URL}/electronics` },
};

function RoadmapPage() {
  return (
    <main className="mx-auto max-w-lg px-4 py-12 text-center">
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold-dark">
        Marketplace vertical
      </p>
      <h1 className="mt-2 text-2xl font-bold text-navy">
        {vertical?.label ?? "Electronics"}
      </h1>
      <p className="mt-3 text-sm text-muted leading-relaxed">
        Electronics is available in local and non-production environments by default. In production,
        set <code className="text-xs">ENABLE_ELECTRONICS_MARKETPLACE=true</code> when launch is
        approved, or <code className="text-xs">ENABLE_ELECTRONICS_MARKETPLACE=false</code> to hide
        it anywhere. We do not show fabricated inventory when the catalogue is empty.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link
          href="/search"
          className={cn(
            "inline-flex h-11 items-center justify-center rounded-xl bg-gold px-5 text-sm font-semibold text-navy",
            "hover:bg-gold-dark"
          )}
        >
          Browse property
        </Link>
        <Link
          href="/vehicles"
          className={cn(
            "inline-flex h-11 items-center justify-center rounded-xl border border-navy/20 bg-white px-5 text-sm font-semibold text-navy",
            "hover:border-navy/40 hover:bg-warm-neutral/60"
          )}
        >
          Browse vehicles
        </Link>
      </div>
    </main>
  );
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(v: string | string[] | undefined): string | undefined {
  if (Array.isArray(v)) return v[0];
  return v;
}

function filterElectronicsFixtures(
  items: ReturnType<typeof getMarketplace45Electronics>,
  filters: {
    q?: string;
    state?: string;
    city?: string;
    product_category?: string;
    brand?: string;
    condition?: string;
    min_price?: number;
    max_price?: number;
  },
) {
  return items.filter((p) => {
    const q = filters.q?.toLowerCase();
    if (
      q &&
      !p.title.toLowerCase().includes(q) &&
      !(p.make ?? "").toLowerCase().includes(q) &&
      !(p.model ?? "").toLowerCase().includes(q)
    ) {
      return false;
    }
    if (filters.state && !p.state?.toLowerCase().includes(filters.state.toLowerCase())) {
      return false;
    }
    if (filters.city && !p.city?.toLowerCase().includes(filters.city.toLowerCase())) {
      return false;
    }
    if (filters.product_category && p.property_type !== filters.product_category) return false;
    if (filters.brand && !(p.make ?? "").toLowerCase().includes(filters.brand.toLowerCase())) {
      return false;
    }
    if (filters.condition && p.condition !== filters.condition) return false;
    if (filters.min_price != null && (p.price ?? 0) < filters.min_price) return false;
    if (filters.max_price != null && (p.price ?? 0) > filters.max_price) return false;
    return true;
  });
}

async function ElectronicsResults({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(first(sp.page) || "1") || 1);
  const q = first(sp.q);
  const state = first(sp.state);
  const city = first(sp.city);
  const product_category = first(sp.product_category);
  const brand = first(sp.brand);
  const condition = first(sp.condition);
  const min_price = first(sp.min_price) ? Number(first(sp.min_price)) : undefined;
  const max_price = first(sp.max_price) ? Number(first(sp.max_price)) : undefined;
  const fixtureFilters = {
    q,
    state,
    city,
    product_category,
    brand,
    condition,
    min_price: Number.isFinite(min_price) ? min_price : undefined,
    max_price: Number.isFinite(max_price) ? max_price : undefined,
  };
  const supabase = await createClient();
  if (!supabase) {
    if (canUseEmptyInventoryFixtures()) {
      const all = getMarketplace45Electronics();
      const filtered = filterElectronicsFixtures(all, fixtureFilters);
      const pageSize = 24;
      const offset = (page - 1) * pageSize;
      const items = filtered.slice(offset, offset + pageSize);
      const total = filtered.length;
      if (items.length === 0) {
        return (
          <DiscoveryEmptyPanel title="No electronics listings yet" subtitle="Check back soon." />
        );
      }
      return (
        <div className={cn(BROWSE_GRID_CLASS, "px-3 pt-2 lg:px-6 xl:px-8")}>
          {items.map((p) => (
            <PropertyCard key={p.id} property={p} layout="desktop" />
          ))}
          <p className="col-span-full pt-4 text-center text-xs text-muted">
            Showing {items.length} of {total} sample listings (local dev)
          </p>
        </div>
      );
    }
    return <p className="px-3 text-sm text-muted">Search is temporarily unavailable.</p>;
  }

  const { items, total } = await queryPublicElectronicsPage(supabase, {
    q,
    state,
    city,
    product_category,
    brand,
    condition,
    min_price: fixtureFilters.min_price,
    max_price: fixtureFilters.max_price,
    page,
    pageSize: 24,
    sort: "newest",
  });

  if (items.length === 0 && canUseEmptyInventoryFixtures()) {
    const all = filterElectronicsFixtures(getMarketplace45Electronics(), fixtureFilters);
    const pageSize = 24;
    const offset = (page - 1) * pageSize;
    const fallbackItems = all.slice(offset, offset + pageSize);
    if (fallbackItems.length === 0) {
      return (
        <DiscoveryEmptyPanel title="No electronics match" subtitle="Try another filter." />
      );
    }
    return (
      <div className={cn(BROWSE_GRID_CLASS, "px-3 lg:px-6 xl:px-8")}>
        {fallbackItems.map((p) => (
          <PropertyCard key={p.id} property={p} layout="desktop" />
        ))}
        <p className="col-span-full pt-4 text-center text-xs text-muted">
          Showing {fallbackItems.length} of {all.length} sample listings (local dev)
        </p>
      </div>
    );
  }

  if (items.length === 0) {
    return <DiscoveryEmptyPanel title="No electronics listings yet" subtitle="Check back soon." />;
  }

  return (
    <div className={cn(BROWSE_GRID_CLASS, "px-3 pt-2 lg:px-6 xl:px-8")}>
      {items.map((p) => (
        <PropertyCard key={p.id} property={p} layout="desktop" />
      ))}
      <p className="col-span-full pt-4 text-center text-xs text-muted">
        Showing {items.length} of {total} listings
      </p>
    </div>
  );
}

export default async function ElectronicsVerticalPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  if (!isLaunchFeatureVisible("electronics_marketplace")) {
    return <RoadmapPage />;
  }

  return (
    <main className="search-hub-canvas min-h-[100dvh] bg-[#f7f8fb] pb-12 lg:pb-8">
      <div className="px-3 pt-4 lg:px-6 xl:px-8">
        <MarketplaceCategoryHeader
          vertical="electronics"
          title="Electronics"
          className="mb-2"
        />
        <Suspense fallback={null}>
          <ElectronicsSearchPanel />
        </Suspense>
        <p className="mt-2 text-center text-xs text-muted lg:text-right">
          <Link href="/agent/listings/electronics" className="font-semibold text-gold-dark">
            Sell electronics
          </Link>
        </p>
      </div>
      <Suspense fallback={<p className="p-4 text-sm text-muted">Loading…</p>}>
        <ElectronicsResults searchParams={searchParams} />
      </Suspense>
    </main>
  );
}