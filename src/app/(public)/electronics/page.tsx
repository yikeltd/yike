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
import { DiscoveryEmptyPanel } from "@/components/marketplace/experience";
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

async function ElectronicsResults({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(first(sp.page) || "1") || 1);
  const q = first(sp.q);
  const supabase = await createClient();
  if (!supabase) {
    if (canUseEmptyInventoryFixtures()) {
      const all = getMarketplace45Electronics();
      const filtered = q
        ? all.filter(
            (p) =>
              p.title.toLowerCase().includes(q.toLowerCase()) ||
              (p.make ?? "").toLowerCase().includes(q.toLowerCase()),
          )
        : all;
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
        <div className={BROWSE_GRID_CLASS}>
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
    page,
    pageSize: 24,
    sort: "newest",
  });

  if (items.length === 0 && canUseEmptyInventoryFixtures()) {
    const all = getMarketplace45Electronics();
    return (
      <div className={BROWSE_GRID_CLASS}>
        {all.slice(0, 15).map((p) => (
          <PropertyCard key={p.id} property={p} layout="desktop" />
        ))}
        <p className="col-span-full pt-4 text-center text-xs text-muted">
          Showing sample electronics listings (database empty)
        </p>
      </div>
    );
  }

  if (items.length === 0) {
    return <DiscoveryEmptyPanel title="No electronics listings yet" subtitle="Check back soon." />;
  }

  return (
    <div className={BROWSE_GRID_CLASS}>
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
    <main className="pb-12">
      <div className="border-b border-border bg-white px-3 py-6">
        <h1 className="text-2xl font-bold text-navy">Electronics</h1>
        <p className="mt-1 text-sm text-muted">Phones, laptops, TVs, gaming and appliances.</p>
        <Link
          href="/agent/listings/electronics"
          className="mt-3 inline-block text-sm font-semibold text-gold-dark underline"
        >
          Sell electronics
        </Link>
      </div>
      <Suspense fallback={<p className="p-4 text-sm text-muted">Loading…</p>}>
        <ElectronicsResults searchParams={searchParams} />
      </Suspense>
    </main>
  );
}