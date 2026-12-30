"use client";

import Image from "next/image";
import Link from "next/link";
import { Car, ChevronRight, Home as HomeIcon, Sparkles } from "lucide-react";
import { isLaunchFeatureVisible } from "@/lib/launch-mode";
import { cn } from "@/lib/utils";

export type HomeHeroVertical = "vehicle" | "property" | "electronics";

type DesktopProps = {
  variant: "desktop";
  value: HomeHeroVertical;
  onChange: (next: HomeHeroVertical) => void;
  className?: string;
};

type MobileProps = {
  variant: "mobile";
  value: HomeHeroVertical;
  onChange: (next: HomeHeroVertical) => void;
  className?: string;
};

type Props = DesktopProps | MobileProps;

export function homeHeroVerticalLabel(vertical: HomeHeroVertical): string {
  if (vertical === "vehicle") return "Vehicles";
  if (vertical === "property") return "Properties";
  return "Electronics";
}

/** Three established verticals — always visible; electronics may be coming-soon when gated. */
export function HomeHeroVerticalSelector(props: Props) {
  const vehiclesOn = isLaunchFeatureVisible("vehicle_marketplace");
  const electronicsLive = isLaunchFeatureVisible("electronics_marketplace");

  if (props.variant === "desktop") {
    const { value, onChange, className } = props;
    const tabs: Array<{
      id: HomeHeroVertical;
      label: string;
      disabled?: boolean;
      soon?: boolean;
    }> = [
      { id: "vehicle", label: "Vehicles", disabled: !vehiclesOn },
      { id: "property", label: "Properties" },
      { id: "electronics", label: "Electronics", soon: !electronicsLive },
    ];

    return (
      <div
        role="tablist"
        aria-label="Marketplace vertical"
        className={cn(
          "inline-flex max-w-full flex-wrap rounded-full border border-white/20 bg-[#031B4E]/90 p-1 backdrop-blur-md shadow-xl gap-0.5",
          className,
        )}
      >
        {tabs.map((tab) => {
          const selected = value === tab.id;
          const inactive = tab.disabled;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              disabled={inactive}
              onClick={() => {
                if (inactive) return;
                onChange(tab.id);
              }}
              className={cn(
                "relative rounded-full px-4 py-2.5 text-[10px] font-black uppercase tracking-wider transition-all sm:px-6 sm:text-xs",
                selected
                  ? "bg-gold text-navy shadow-md"
                  : inactive
                    ? "cursor-not-allowed text-white/40"
                    : "text-white hover:text-gold",
              )}
            >
              {tab.label}
              {tab.soon ? (
                <span className="ml-1.5 rounded-full bg-white/15 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wide text-white/85">
                  Soon
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    );
  }

  const { value, onChange, className } = props;

  const cards: Array<{
    id: HomeHeroVertical;
    title: string;
    subtitle: string;
    image: string;
    icon: typeof Car;
    live: boolean;
    href?: string;
  }> = [
    {
      id: "vehicle",
      title: "Vehicles",
      subtitle: "Cars • SUVs • Trucks",
      image:
        "https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?w=600&q=80&fit=crop",
      icon: Car,
      live: vehiclesOn,
    },
    {
      id: "property",
      title: "Properties",
      subtitle: "Homes • Land • Commercial",
      image:
        "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=600&q=80&fit=crop",
      icon: HomeIcon,
      live: true,
    },
    {
      id: "electronics",
      title: "Electronics",
      subtitle: electronicsLive ? "Phones • Laptops • TVs" : "Coming soon",
      image:
        "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=600&q=80&fit=crop",
      icon: Sparkles,
      live: electronicsLive,
      href: electronicsLive ? "/electronics" : undefined,
    },
  ];

  return (
    <section
      className={cn("grid grid-cols-3 gap-2", className)}
      aria-label="Marketplace vertical"
    >
      {cards.map((card) => {
        const selected = value === card.id;
        const Icon = card.icon;
        const useLink = card.id === "electronics" && card.live && card.href;

        const body = (
          <>
            <Image
              src={card.image}
              alt=""
              fill
              className="object-cover brightness-[0.55]"
            />
            <div className="relative z-10 flex items-start justify-between w-full gap-1">
              <div className="min-w-0 space-y-0.5">
                <h2 className="text-xs font-black text-white leading-tight sm:text-sm">
                  {card.title}
                </h2>
                <p className="text-[9px] font-bold text-white/80 line-clamp-2 sm:text-[10px]">
                  {card.subtitle}
                </p>
              </div>
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gold/90 text-navy shadow-sm sm:h-7 sm:w-7">
                <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </span>
            </div>
            <div className="relative z-10 flex items-center">
              {!card.live && card.id === "electronics" ? (
                <span className="rounded-full bg-white/20 px-2 py-0.5 text-[9px] font-bold uppercase text-white">
                  Soon
                </span>
              ) : (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gold text-navy shadow-md sm:h-6 sm:w-6">
                  <ChevronRight className="h-3 w-3 stroke-[3] sm:h-3.5 sm:w-3.5" />
                </span>
              )}
            </div>
          </>
        );

        const shellClass = cn(
          "pressable relative overflow-hidden rounded-2xl sm:rounded-3xl p-2.5 sm:p-3.5 text-left shadow-md transition-all flex flex-col justify-between border min-h-[7.5rem] sm:min-h-[8rem]",
          selected ? "border-gold ring-2 ring-gold/40" : "border-navy/10",
          !card.live && card.id === "vehicle" && "opacity-80",
        );

        if (useLink && card.href) {
          return (
            <Link key={card.id} href={card.href} className={shellClass}>
              {body}
            </Link>
          );
        }

        return (
          <button
            key={card.id}
            type="button"
            disabled={card.id === "vehicle" && !card.live}
            onClick={() => {
              if (card.id === "electronics" && !card.live) {
                onChange("electronics");
                return;
              }
              if (card.id === "vehicle" && !card.live) return;
              onChange(card.id);
            }}
            className={shellClass}
          >
            {body}
          </button>
        );
      })}
    </section>
  );
}

/** Panel shown under desktop hero when Electronics is selected. */
export function HomeHeroElectronicsPanel({ live }: { live: boolean }) {
  if (!live) {
    return (
      <div className="rounded-3xl border border-white/20 bg-[#031B4E]/90 p-5 backdrop-blur-md shadow-2xl text-center sm:text-left">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-gold">Electronics</p>
        <p className="mt-2 text-sm font-medium text-white/90">
          Phones, laptops, and gadgets are on the roadmap. Browse Property and Vehicles today — we
          will enable the full electronics marketplace when launch is approved.
        </p>
        <p className="mt-2 text-xs text-white/60">
          Production stays off until{" "}
          <code className="text-[10px] text-white/80">ENABLE_ELECTRONICS_MARKETPLACE=true</code>.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-white/20 bg-[#031B4E]/90 p-4 backdrop-blur-md shadow-2xl">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-gold">Electronics</p>
      <p className="mt-1 text-sm text-white/85">
        Browse phones, computers, appliances, and more — real seller listings only.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link
          href="/electronics"
          className="inline-flex h-11 items-center justify-center rounded-xl bg-gold px-5 text-sm font-semibold text-navy hover:bg-gold-dark"
        >
          Browse electronics
        </Link>
        <Link
          href="/agent/listings/electronics"
          className="inline-flex h-11 items-center justify-center rounded-xl border border-white/25 px-5 text-sm font-semibold text-white hover:bg-white/10"
        >
          Sell electronics
        </Link>
      </div>
    </div>
  );
}