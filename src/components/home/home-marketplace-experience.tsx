"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { MapPin } from "lucide-react";
import {
  HomeHeroVerticalSelector,
  type HomeHeroVertical,
} from "@/components/home/home-hero-vertical-selector";
import { HomeAdSlot } from "@/components/ads/home-ad-slot";
import { PropertyGrid } from "@/components/property/property-grid";
import { VehicleCard } from "@/components/marketplace/vehicle-card";
import type { BrowseSearchPayload } from "@/components/search/browse-listings-block";
import { HOME_RAIL_GRID_CLASS } from "@/lib/marketplace/browse-grid";
import { MarketplaceLocationIndicator } from "@/components/location/marketplace-location-indicator";
import {
  QuickFinderBar,
  MarketplaceSection,
  DealerDiscoveryRow,
  CarouselRail,
} from "@/components/marketplace/experience";
import type { DiscoveryDealerCard } from "@/lib/home/discovery-from-pool";
import {
  homeCategoryQueryValue,
  parseHomeCategory,
  type HomeMarketplaceCategory,
} from "@/lib/home/marketplace-category";
import type { Advertisement, Property } from "@/types/database";
import type { LocationScope } from "@/lib/marketplace-location";
import {
  featuredRailCopy,
  recentRailCopy,
  trendingRailCopy,
  luxuryRailCopy,
  nationwideRailCopy,
} from "@/lib/marketplace-location";
import { isLaunchFeatureVisible } from "@/lib/launch-mode";
import { getStateForCity } from "@/lib/constants";
import { budgetValueFromSearchParams } from "@/lib/budget-ranges";
import { chipKeyFromParams } from "@/lib/home-search-params";
import { saveBrowsePreferences } from "@/lib/browse-preferences";
import { addRecentSearch } from "@/lib/search-recent";
import { cn } from "@/lib/utils";
import { getMarketplace45Electronics } from "@/lib/marketplace-45-ui-fixtures";
import { canUseEmptyInventoryFixtures } from "@/lib/demo-ui-fixtures";
import { HomeHeroCategoryChips } from "@/components/home/home-hero-category-chips";
import { brand } from "@/lib/design/tokens";

type RailSlice = {
  items: Property[];
  scope: LocationScope;
  expanded: boolean;
};

type PropertyRails = {
  featured: RailSlice;
  recent: RailSlice;
  nearYou: RailSlice;
  trending: RailSlice;
  luxury: RailSlice;
  nationwide: Property[];
  commercial: Property[];
  featuredExtra: Property[];
};

type VehicleRails = {
  featured: RailSlice;
  recent: RailSlice;
  lowMileage: RailSlice;
  trending: RailSlice;
  luxury: RailSlice;
  nationwide: Property[];
  premium: Property[];
  commercial: Property[];
  budget: Property[];
  suv: Property[];
  pickup: Property[];
  nearYou: RailSlice;
};

type Props = {
  initialCategory: HomeMarketplaceCategory;
  propertyRails: PropertyRails;
  vehicleRails: VehicleRails;
  marketplaceLocation?: { city: string; state?: string } | null;
  showingDemoFixtures?: boolean;
  homepageTopAd?: Advertisement | null;
  dealers?: DiscoveryDealerCard[];
  categoryCounts?: {
    vehicle?: Record<string, number>;
    property?: Record<string, number>;
  };
};

function PropertyRail({
  items,
  trackFeatured,
}: {
  items: Property[];
  trackFeatured?: boolean;
}) {
  return (
    <PropertyGrid
      properties={items}
      richEmpty={false}
      cardVariant="browse"
      gridClassName={HOME_RAIL_GRID_CLASS}
      trackFeaturedAnalytics={trackFeatured}
      priorityCount={2}
    />
  );
}

function VehicleRail({ items }: { items: Property[] }) {
  return (
    <div className={HOME_RAIL_GRID_CLASS}>
      {items.map((vehicle, i) => (
        <VehicleCard
          key={vehicle.id}
          vehicle={vehicle}
          variant="browse"
          priorityImage={i < 2}
        />
      ))}
    </div>
  );
}

import { HomeDesktopView } from "@/components/home/home-desktop-view";

export function HomeMarketplaceExperience({
  initialCategory,
  propertyRails,
  vehicleRails,
  marketplaceLocation = null,
  showingDemoFixtures = false,
  homepageTopAd = null,
  dealers = [],
  categoryCounts: _categoryCounts = {},
}: Props) {
  void _categoryCounts;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const vehiclesOn = isLaunchFeatureVisible("vehicle_marketplace");
  const [, startTransition] = useTransition();

  const [category, setCategory] = useState<HomeMarketplaceCategory>(() =>
    vehiclesOn ? initialCategory : "property",
  );
  const [heroVertical, setHeroVertical] = useState<HomeHeroVertical>(() =>
    vehiclesOn && initialCategory === "vehicle" ? "vehicle" : "property",
  );
  const [heroChip, setHeroChip] = useState("");

  useEffect(() => {
    const fromUrl = parseHomeCategory(searchParams.get("category"));
    const next = vehiclesOn ? fromUrl : "property";
    setCategory(next);
    setHeroVertical(next);
  }, [searchParams, vehiclesOn]);

  const syncCategory = useCallback(
    (next: HomeMarketplaceCategory) => {
      if (!vehiclesOn && next === "vehicle") return;
      setCategory(next);
      setHeroVertical(next);
      const params = new URLSearchParams(searchParams.toString());
      params.set("category", homeCategoryQueryValue(next));
      if (next === "vehicle") {
        ["type", "hub", "property_type", "min", "max", "area"].forEach((k) =>
          params.delete(k),
        );
      }
      const qs = params.toString();
      startTransition(() => {
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      });
    },
    [pathname, router, searchParams, vehiclesOn, startTransition],
  );

  const handleHeroVerticalChange = useCallback(
    (next: HomeHeroVertical) => {
      setHeroVertical(next);
      setHeroChip("");
      if (next === "vehicle" || next === "property") {
        syncCategory(next);
      }
    },
    [syncCategory],
  );

  const browseInitial = useMemo(() => {
    const type = searchParams.get("type") ?? "";
    const hub = searchParams.get("hub") ?? "";
    const pt = searchParams.get("property_type") ?? "";
    const city =
      searchParams.get("city") ?? marketplaceLocation?.city ?? "";
    const area = searchParams.get("area") ?? "";
    const state =
      searchParams.get("state") ??
      marketplaceLocation?.state ??
      (city ? getStateForCity(city) ?? "" : "");
    const min = searchParams.get("min") ?? undefined;
    const max = searchParams.get("max") ?? undefined;
    const budgetValue = budgetValueFromSearchParams(min, max);
    return {
      dealKey: chipKeyFromParams({ type, hub, propertyType: pt }),
      state,
      city,
      area,
      propertyType: pt === "shop" ? "" : pt,
      budgetValue,
    };
  }, [searchParams, marketplaceLocation]);

  const handlePropertySearch = useCallback(
    ({ params, label }: BrowseSearchPayload) => {
      saveBrowsePreferences({
        city: params.get("city") || undefined,
        area: params.get("area") || undefined,
        listingType: params.get("type") || undefined,
        propertyType: params.get("property_type") || undefined,
        minPrice: params.get("min") ? Number(params.get("min")) : undefined,
        maxPrice: params.get("max") ? Number(params.get("max")) : undefined,
      });
      const qs = params.toString();
      const href = qs ? `/search?${qs}` : "/search";
      addRecentSearch({ label, href });
      router.push(href);
    },
    [router],
  );

  const handleVehicleSearch = useCallback(
    ({ params, label }: BrowseSearchPayload) => {
      const qs = params.toString();
      const href = qs ? `/vehicles?${qs}` : "/vehicles";
      addRecentSearch({ label, href });
      router.push(href);
    },
    [router],
  );

  const isVehicle = heroVertical === "vehicle";
  const isElectronics = heroVertical === "electronics";
  const kind = isVehicle ? "vehicle" : isElectronics ? "property" : "property";

  const electronicsPool = useMemo(() => {
    if (!isElectronics) return [] as Property[];
    if (canUseEmptyInventoryFixtures()) return getMarketplace45Electronics();
    return propertyRails.nationwide.filter((p) => p.asset_type === "ELECTRONICS");
  }, [isElectronics, propertyRails.nationwide]);

  const desktopBrowseHref = isElectronics
    ? "/electronics"
    : isVehicle
      ? "/vehicles"
      : "/search";
  const loc = marketplaceLocation
    ? {
        city: marketplaceLocation.city,
        state: marketplaceLocation.state ?? "",
        source: "cookie" as const,
        updatedAt: 0,
      }
    : null;

  const rails = isVehicle ? vehicleRails : propertyRails;

  const featuredNearItems = isElectronics
    ? electronicsPool.slice(0, 8)
    : isVehicle
      ? vehicleRails.featured.items
      : propertyRails.nearYou.items.length > 0
        ? propertyRails.nearYou.items
        : propertyRails.featured.items;
  const featuredNearScope = isVehicle
    ? vehicleRails.featured.scope
    : propertyRails.nearYou.items.length > 0
      ? propertyRails.nearYou.scope
      : propertyRails.featured.scope;
  const featuredCopy = featuredRailCopy(loc, featuredNearScope, kind);

  const recentCopy = recentRailCopy(loc, rails.recent.scope, kind);
  const trendingCopy = trendingRailCopy(
    loc,
    isVehicle ? vehicleRails.trending.scope : propertyRails.trending.scope,
    kind,
  );
  const luxuryCopy = luxuryRailCopy(loc, rails.luxury.scope, kind);
  const nationwideCopy = nationwideRailCopy(kind);

  return (
    <div className="home-canvas min-h-[100dvh] pb-24 lg:pb-8 bg-[#f7f9fc]">
      {showingDemoFixtures ? (
        <div
          role="status"
          className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-semibold text-amber-950"
        >
          Sample listings shown — inventory in your area is still growing. Real moderated listings appear as sellers join.
        </div>
      ) : null}
      {/* DESKTOP EXPERIENCE (RESTORED LEGACY HOMEPAGE) */}
      <HomeDesktopView
        vertical={heroVertical}
        onVerticalChange={handleHeroVerticalChange}
        onVehicleSearch={handleVehicleSearch}
        onPropertySearch={handlePropertySearch}
        browseInitial={{
          state: browseInitial.state,
          city: browseInitial.city,
          budgetValue: browseInitial.budgetValue,
        }}
        sectionBrowseHref={desktopBrowseHref}
        featuredItems={featuredNearItems}
        trendingItems={
          isElectronics
            ? electronicsPool.slice(0, 8)
            : isVehicle
              ? vehicleRails.trending.items
              : propertyRails.trending.items
        }
        recentItems={
          isElectronics
            ? electronicsPool.slice(0, 12)
            : isVehicle
              ? vehicleRails.recent.items
              : propertyRails.recent.items
        }
        luxuryItems={
          isElectronics
            ? electronicsPool.slice(4, 12)
            : isVehicle
              ? vehicleRails.luxury.items.length > 0
                ? vehicleRails.luxury.items
                : vehicleRails.featured.items
              : propertyRails.luxury.items.length > 0
                ? propertyRails.luxury.items
                : propertyRails.featured.items
        }
        nationwideItems={
          isElectronics
            ? electronicsPool
            : isVehicle
              ? vehicleRails.nationwide
              : propertyRails.nationwide
        }
      />

      {/* MOBILE EXPERIENCE */}
      <div className="lg:hidden">
        {homepageTopAd ? (
          <div className="bg-[#031B4E] px-3 pt-3 sm:px-6">
            <div className="mx-auto max-w-7xl">
              <HomeAdSlot
                ad={homepageTopAd}
                placement="homepage_top"
                className="pb-2"
              />
            </div>
          </div>
        ) : null}

        {/* 1. MOBILE HEADER */}
        <header className="sticky top-0 z-40 bg-[#031B4E] px-3 pb-2.5 pt-2.5 text-white shadow-xl">
        <div className="mx-auto flex max-w-7xl items-center">
          {/* Logo & Search Field Pill */}
          <div className="relative flex flex-1 items-center bg-white rounded-full h-11 px-2.5 shadow-sm border border-white/20">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#031B4E] text-gold font-black text-xs shrink-0">
              <Image src={brand.logoSm} alt="Yike Logo" width={22} height={22} className="h-5.5 w-5.5 object-contain" unoptimized />
            </div>
            <Link
              href="/search"
              className="flex flex-1 items-center px-2 text-xs font-medium text-navy/60 truncate"
            >
              <span>Search vehicles, property & electronics</span>
            </Link>
            <div className="flex items-center shrink-0">
              <MarketplaceLocationIndicator
                size="sm"
                variant="chip"
                className="!bg-navy/5 !border-navy/10 !text-navy hover:!bg-navy/10"
              />
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-3 pt-3 sm:px-6 lg:px-6 lg:pt-4 xl:px-8 space-y-4">
        
        {/* 2. CATEGORY HERO — Vehicles, Properties, Electronics */}
        <HomeHeroVerticalSelector
          variant="mobile"
          value={heroVertical}
          onChange={handleHeroVerticalChange}
        />

        <HomeHeroCategoryChips
          vertical={heroVertical}
          value={heroChip}
          onChange={setHeroChip}
          className="pt-1"
        />

        {/* 4. FEATURED CAROUSEL */}
        <MarketplaceSection title="Featured" href={featuredCopy.href} band="white">
          <CarouselRail items={featuredNearItems} kind={kind} />
        </MarketplaceSection>

        {/* 5. TRENDING CAROUSEL */}
        <MarketplaceSection
          title="Trending"
          href={isElectronics ? "/electronics" : trendingCopy.href}
          band="warm"
        >
          <CarouselRail
            items={
              isElectronics
                ? electronicsPool.slice(0, 8)
                : isVehicle
                  ? vehicleRails.trending.items
                  : propertyRails.trending.items
            }
            kind={kind}
          />
        </MarketplaceSection>

        {/* 6. RECENTLY ADDED NEAR YOU CAROUSEL */}
        <MarketplaceSection
          title={isElectronics ? "Recently added" : recentCopy.title}
          href={isElectronics ? "/electronics" : recentCopy.href}
          band="ivory"
        >
          <CarouselRail
            items={
              isElectronics
                ? electronicsPool.slice(0, 10)
                : isVehicle
                  ? vehicleRails.recent.items
                  : propertyRails.recent.items
            }
            kind={kind}
          />
        </MarketplaceSection>

        {dealers.length > 0 ? (
          <DealerDiscoveryRow
            dealers={dealers}
            title="🛡️ Verified Dealers & Developers"
            subtitle="Trusted businesses with live inventory on Yike"
          />
        ) : null}

        {/* 8. QUICK FILTERS */}
        {!isElectronics ? (
          <div className="py-0.5">
            <QuickFinderBar
              category={isVehicle ? "vehicle" : "property"}
              heroChip={heroChip}
              onSearch={isVehicle ? handleVehicleSearch : handlePropertySearch}
              initial={{
                state: browseInitial.state,
                city: browseInitial.city,
                budgetValue: browseInitial.budgetValue,
                propertyType: browseInitial.propertyType,
              }}
              tone="light"
            />
          </div>
        ) : (
          <div className="rounded-2xl border border-navy/10 bg-white px-3 py-3 text-center text-sm text-navy">
            <Link
              href={
                heroChip
                  ? `/electronics?product_category=${encodeURIComponent(heroChip)}`
                  : "/electronics"
              }
              className="font-semibold text-gold-dark underline"
            >
              Browse electronics listings
            </Link>
          </div>
        )}

        {/* 9. PREMIUM PICKS CAROUSEL */}
        <MarketplaceSection
          title="Premium Picks"
          href={isElectronics ? "/electronics" : isVehicle ? "/vehicles?featured=1" : "/search?premium=1"}
          band="sand"
        >
          <CarouselRail
            items={
              isElectronics
                ? electronicsPool.slice(3, 11)
                : isVehicle
                  ? vehicleRails.premium.length > 0
                    ? vehicleRails.premium
                    : vehicleRails.featured.items
                  : propertyRails.featuredExtra.length > 0
                    ? propertyRails.featuredExtra
                    : propertyRails.featured.items
            }
            kind={kind}
          />
        </MarketplaceSection>

        {!isElectronics ? (
          <>
            <MarketplaceSection title="SUVs" href="/vehicles?category=suv" band="white">
              <CarouselRail
                items={
                  isVehicle
                    ? vehicleRails.suv.length > 0
                      ? vehicleRails.suv
                      : vehicleRails.recent.items
                    : propertyRails.recent.items
                }
                kind={kind}
              />
            </MarketplaceSection>

            <MarketplaceSection title="Pickups" href="/vehicles?category=truck" band="ivory">
              <CarouselRail
                items={
                  isVehicle
                    ? vehicleRails.pickup.length > 0
                      ? vehicleRails.pickup
                      : vehicleRails.trending.items
                    : propertyRails.trending.items
                }
                kind={kind}
              />
            </MarketplaceSection>

            <MarketplaceSection title="Commercial" href="/vehicles?category=commercial" band="warm">
              <CarouselRail
                items={
                  isVehicle
                    ? vehicleRails.commercial.length > 0
                      ? vehicleRails.commercial
                      : vehicleRails.nationwide
                    : propertyRails.commercial.length > 0
                      ? propertyRails.commercial
                      : propertyRails.nationwide
                }
                kind={kind}
              />
            </MarketplaceSection>
          </>
        ) : null}

        {/* 13. LUXURY CAROUSEL */}
        <MarketplaceSection
          title="Luxury"
          href={isElectronics ? "/electronics" : luxuryCopy.href}
          band="sand"
        >
          <CarouselRail
            items={
              isElectronics
                ? electronicsPool.slice(5, 13)
                : isVehicle
                  ? vehicleRails.luxury.items.length > 0
                    ? vehicleRails.luxury.items
                    : vehicleRails.featured.items
                  : propertyRails.luxury.items.length > 0
                    ? propertyRails.luxury.items
                    : propertyRails.featured.items
            }
            kind={kind}
          />
        </MarketplaceSection>

        <MarketplaceSection
          title={isElectronics ? "More electronics" : "Nearby · Aba GRA"}
          href={isElectronics ? "/electronics" : isVehicle ? "/vehicles" : "/search"}
          band="white"
        >
          <CarouselRail
            items={
              isElectronics
                ? electronicsPool.slice(8, 16)
                : isVehicle
                  ? vehicleRails.nearYou.items.length > 0
                    ? vehicleRails.nearYou.items
                    : vehicleRails.recent.items
                  : propertyRails.nearYou.items.length > 0
                    ? propertyRails.nearYou.items
                    : propertyRails.recent.items
            }
            kind={kind}
          />
        </MarketplaceSection>

        <MarketplaceSection
          title="All Listings"
          href={isElectronics ? "/electronics" : nationwideCopy.href}
          band="white"
        >
          <CarouselRail
            items={
              isElectronics
                ? electronicsPool
                : isVehicle
                  ? vehicleRails.nationwide
                  : propertyRails.nationwide
            }
            kind={kind}
          />
        </MarketplaceSection>

        {/* DYNAMIC FOOTER ADVERTISEMENT (ONLY RENDERS IF ACTIVE CAMPAIGN EXISTS) */}
        {homepageTopAd ? (
          <section className="pt-2 pb-2">
            <HomeAdSlot ad={homepageTopAd} placement="homepage_slot_1" />
          </section>
        ) : null}

        </div>
      </div>
    </div>
  );
}
