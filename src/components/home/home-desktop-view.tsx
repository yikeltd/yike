"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Property } from "@/types/database";
import { formatPrice } from "@/lib/utils";
import { isTrustVerified } from "@/lib/hub-filters";
import { listingPath } from "@/lib/marketplace/listing-path";
import { ListingSaveButton } from "@/components/marketplace/listing-save-button";
import { HeaderDesktop } from "@/components/layout/header-desktop";
import {
  HomeHeroElectronicsPanel,
  HomeHeroVerticalSelector,
  type HomeHeroVertical,
} from "@/components/home/home-hero-vertical-selector";
import { HomeDesktopVehicleSearch } from "@/components/home/home-desktop-vehicle-search";
import { HomeDesktopPropertySearch } from "@/components/home/home-desktop-property-search";
import type { BrowseSearchPayload } from "@/components/search/browse-listings-block";
import { isLaunchFeatureVisible } from "@/lib/launch-mode";

type Props = {
  vertical: HomeHeroVertical;
  onVerticalChange: (next: HomeHeroVertical) => void;
  onVehicleSearch: (payload: BrowseSearchPayload) => void;
  onPropertySearch: (payload: BrowseSearchPayload) => void;
  browseInitial?: {
    state?: string;
    city?: string;
    budgetValue?: string;
  };
  featuredItems: Property[];
  trendingItems: Property[];
  recentItems: Property[];
  luxuryItems: Property[];
  nationwideItems: Property[];
  sectionBrowseHref?: string;
};

export function HomeDesktopView({
  vertical: category,
  onVerticalChange,
  onVehicleSearch,
  onPropertySearch,
  browseInitial,
  featuredItems,
  trendingItems,
  recentItems,
  luxuryItems,
  nationwideItems,
  sectionBrowseHref = "/search",
}: Props) {
  const router = useRouter();
  const electronicsLive = isLaunchFeatureVisible("electronics_marketplace");

  function renderDesktopSection(title: string, href: string, items: Property[]) {
    const displayItems = items.slice(0, 4);

    return (
      <section className="space-y-4 pt-6">
        <div className="flex items-center justify-between border-l-4 border-gold pl-3">
          <h2 className="text-xl font-black tracking-tight text-navy">{title}</h2>
          <Link
            href={href}
            className="text-xs font-bold text-gold-dark hover:underline flex items-center gap-1"
          >
            <span>View all</span>
            <span>→</span>
          </Link>
        </div>

        <div className="grid grid-cols-4 gap-6">
          {displayItems.map((item) => {
            const price = formatPrice(
              Number(item.price),
              item.payment_period,
              item.listing_type,
            );
            const verified = isTrustVerified(item);
            const photo =
              item.media_urls?.[0] ||
              "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800&q=80&fit=crop";

            return (
              <div
                key={item.id}
                className="group relative flex flex-col overflow-hidden rounded-3xl bg-white border border-slate-200/80 shadow-md transition-all hover:shadow-xl hover:-translate-y-1"
              >
                <Link href={listingPath(item)} className="relative aspect-[4/3] w-full overflow-hidden bg-navy">
                  <Image
                    src={photo}
                    alt={item.title}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 z-10">
                    <span className="rounded-md bg-gold px-2 py-0.5 text-[10px] font-black uppercase text-navy shadow-xs">
                      Feat
                    </span>
                    {verified ? (
                      <span className="rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-black text-white shadow-xs flex items-center gap-0.5">
                        ✓ Verified
                      </span>
                    ) : null}
                  </div>
                  <div className="absolute top-3 right-3 z-10">
                    <ListingSaveButton
                      listingId={item.id}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-navy backdrop-blur-md shadow-md hover:scale-110 transition-transform"
                    />
                  </div>
                </Link>
                <div className="p-4 space-y-1 bg-white">
                  <p className="text-lg font-black text-navy tracking-tight">{price}</p>
                  <h3 className="text-xs font-bold text-navy/80 line-clamp-1 group-hover:text-gold-dark transition-colors">
                    {item.title}
                  </h3>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <div className="hidden lg:block min-h-screen bg-[#f8fafc] text-navy pb-16">
      <HeaderDesktop />

      <section className="px-8 pt-6">
        <div className="mx-auto max-w-7xl">
          <div className="relative w-full aspect-[2.8/1] overflow-hidden rounded-[2.5rem] bg-navy shadow-2xl">
            <Image
              src="/images/hero.webp"
              alt="Yike Desktop Hero"
              fill
              priority
              className="object-cover object-center brightness-[0.7]"
            />

            <div className="absolute inset-x-8 bottom-8 z-10 space-y-4">
              <HomeHeroVerticalSelector
                variant="desktop"
                value={category}
                onChange={onVerticalChange}
              />

              {category === "electronics" ? (
                <HomeHeroElectronicsPanel
                  live={electronicsLive}
                  onSearch={({ params }) => {
                    const qs = params.toString();
                    router.push(qs ? `/electronics?${qs}` : "/electronics");
                  }}
                />
              ) : category === "vehicle" ? (
                <HomeDesktopVehicleSearch
                  key={`vehicle-${browseInitial?.state ?? ""}-${browseInitial?.city ?? ""}`}
                  initial={{
                    state: browseInitial?.state,
                    city: browseInitial?.city,
                    budgetValue: browseInitial?.budgetValue,
                  }}
                  onSearch={onVehicleSearch}
                />
              ) : (
                <HomeDesktopPropertySearch
                  key={`property-${browseInitial?.state ?? ""}-${browseInitial?.city ?? ""}`}
                  initial={{
                    state: browseInitial?.state,
                    city: browseInitial?.city,
                    budgetValue: browseInitial?.budgetValue,
                  }}
                  onSearch={onPropertySearch}
                />
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-8 space-y-6">
        {renderDesktopSection("Featured", `${sectionBrowseHref}?featured=1`, featuredItems)}
        {renderDesktopSection("Trending", `${sectionBrowseHref}?trending=1`, trendingItems)}
        {renderDesktopSection("Recently Added", sectionBrowseHref, recentItems)}
        {renderDesktopSection("Premium Picks", `${sectionBrowseHref}?premium=1`, luxuryItems)}
        {renderDesktopSection("All Listings", sectionBrowseHref, nationwideItems)}
      </div>
    </div>
  );
}