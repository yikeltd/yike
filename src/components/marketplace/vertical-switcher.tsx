"use client";

import Link from "next/link";
import { isLaunchFeatureVisible } from "@/lib/launch-mode";

/** Vehicles / Property switcher for marketplace discovery surfaces (Vehicles primary). */
export function MarketplaceVerticalSwitcher({
  active,
}: {
  active: "property" | "vehicle" | "electronics";
}) {
  const vehiclesOn = isLaunchFeatureVisible("vehicle_marketplace");
  const electronicsOn = isLaunchFeatureVisible("electronics_marketplace");

  const tabClass = (on: boolean) =>
    on
      ? "rounded-full bg-navy px-3 py-1.5 text-white sm:px-4"
      : "rounded-full px-3 py-1.5 text-navy/60 sm:px-4";

  return (
    <div className="inline-flex max-w-full flex-wrap justify-center gap-0.5 rounded-full border border-navy/12 bg-white p-1 text-xs font-semibold sm:text-sm">
      {vehiclesOn ? (
        <Link href="/vehicles" className={tabClass(active === "vehicle")}>
          Vehicles
        </Link>
      ) : null}
      <Link href="/search" className={tabClass(active === "property")}>
        Property
      </Link>
      {electronicsOn ? (
        <Link href="/electronics" className={tabClass(active === "electronics")}>
          Electronics
        </Link>
      ) : null}
    </div>
  );
}
