import Link from "next/link";
import type { Metadata } from "next";
import { MARKETPLACE_VERTICALS } from "@/lib/marketplace/verticals";
import { cn } from "@/lib/utils";

const vertical = MARKETPLACE_VERTICALS.find((v) => v.id === "electronics");

export const metadata: Metadata = {
  title: "Electronics — Coming soon | Yike",
  description:
    "Electronics on Yike are in development. Browse property and vehicles today — no listings or seller claims are shown until launch.",
  robots: { index: true, follow: true },
};

export default function ElectronicsVerticalPage() {
  return (
    <main className="mx-auto max-w-lg px-4 py-12 text-center">
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold-dark">
        Marketplace vertical
      </p>
      <h1 className="mt-2 text-2xl font-bold text-navy">
        {vertical?.label ?? "Electronics"}
      </h1>
      <p className="mt-3 text-sm text-muted leading-relaxed">
        Phones, computers, appliances and gadgets are on our roadmap. We are not listing
        electronics inventory yet — this avoids empty search results or misleading seller badges.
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
      <p className="mt-8 text-xs text-muted">
        Sell today:{" "}
        <Link href="/agent/listings/choose" className="font-semibold text-navy underline">
          property or vehicle listings
        </Link>
        .
      </p>
    </main>
  );
}