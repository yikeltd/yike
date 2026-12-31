import Link from "next/link";
import { Home, Car } from "lucide-react";
import { isLaunchFeatureVisible } from "@/lib/launch-mode";
import { Sparkles } from "lucide-react";

export function ListingCategoryChooser() {
  const vehiclesOn = isLaunchFeatureVisible("vehicle_marketplace");
  const electronicsOn = isLaunchFeatureVisible("electronics_marketplace");

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <h1 className="text-2xl font-bold text-navy">What are you listing?</h1>
      <p className="mt-2 text-sm text-muted">
        Choose a category. You will use the guided listing engine with photo checks and server validation.
      </p>

      <div className="mt-8 grid gap-4">
        <Link
          href="/agent/listings/property"
          className="pressable flex items-start gap-4 rounded-2xl border border-navy/10 bg-white p-5 shadow-sm hover:border-gold/40"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy/5 text-navy">
            <Home className="h-6 w-6" aria-hidden />
          </span>
          <span>
            <span className="block font-bold text-navy">Property</span>
            <span className="mt-1 block text-sm text-muted">
              Rent or sale — apartments, land, commercial, shortlet.
            </span>
          </span>
        </Link>

        {vehiclesOn ? (
          <Link
            href="/agent/listings/vehicle"
            className="pressable flex items-start gap-4 rounded-2xl border border-navy/10 bg-white p-5 shadow-sm hover:border-gold/40"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy/5 text-navy">
              <Car className="h-6 w-6" aria-hidden />
            </span>
            <span>
              <span className="block font-bold text-navy">Vehicle</span>
              <span className="mt-1 block text-sm text-muted">
                Cars, SUVs, trucks, and other road vehicles.
              </span>
            </span>
          </Link>
        ) : (
          <p className="rounded-xl border border-dashed border-navy/15 bg-surface/50 px-4 py-3 text-sm text-muted">
            Vehicle listings are temporarily unavailable. Check back soon or list property today.
          </p>
        )}

        {electronicsOn ? (
          <Link
            href="/agent/listings/electronics"
            className="pressable flex items-start gap-4 rounded-2xl border border-navy/10 bg-white p-5 shadow-sm hover:border-gold/40"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy/5 text-navy">
              <Sparkles className="h-6 w-6" aria-hidden />
            </span>
            <span>
              <span className="block font-bold text-navy">Electronics</span>
              <span className="mt-1 block text-sm text-muted">
                Phones, laptops, TVs, gaming gear and appliances.
              </span>
            </span>
          </Link>
        ) : null}
      </div>
    </div>
  );
}