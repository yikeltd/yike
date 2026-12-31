"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { BuyerListingEnquiry, ListingEnquiryMetadata } from "@/lib/listing-enquiries/types";

function listingHref(enquiry: BuyerListingEnquiry): string | null {
  const listing = enquiry.listing;
  if (!listing?.slug) return null;
  const asset = listing.asset_type ?? "PROPERTY";
  if (asset === "VEHICLE") return `/vehicles/${listing.slug}`;
  if (asset === "ELECTRONICS") return `/electronics/${listing.slug}`;
  return `/properties/${listing.slug}`;
}

export function BuyerEnquiriesClient() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [enquiries, setEnquiries] = useState<BuyerListingEnquiry[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/enquiries");
    const data = (await res.json().catch(() => ({}))) as {
      enquiries?: BuyerListingEnquiry[];
      error?: string;
    };
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Could not load enquiries.");
      return;
    }
    setEnquiries(data.enquiries ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return <p className="text-sm text-muted">Loading your enquiries…</p>;
  }

  if (error) {
    return (
      <p className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
        {error}
      </p>
    );
  }

  if (enquiries.length === 0) {
    return (
      <p className="text-sm text-muted">
        No written enquiries yet. Use &quot;Send a written enquiry&quot; on a listing, or contact
        sellers via WhatsApp (those appear in your activity when persisted).
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {enquiries.map((row) => {
        const meta = (row.metadata ?? {}) as ListingEnquiryMetadata;
        const href = listingHref(row);
        return (
          <li key={row.id} className="rounded-xl border border-border bg-white p-4 text-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-navy">
                  {row.listing?.title ?? "Listing"}
                  {meta.yike_reference ? (
                    <span className="ml-2 text-xs font-normal text-muted">
                      {meta.yike_reference}
                    </span>
                  ) : null}
                </p>
                <p className="text-xs text-muted capitalize">{row.status}</p>
              </div>
              {href ? (
                <Link href={href} className="text-xs font-semibold text-gold-dark underline">
                  View listing
                </Link>
              ) : null}
            </div>
            {meta.buyer_message ? (
              <p className="mt-2 text-muted">
                <span className="text-[10px] font-bold uppercase text-navy/60">You</span>
                <br />
                {meta.buyer_message}
              </p>
            ) : null}
            {meta.seller_response ? (
              <p className="mt-2 rounded-lg bg-surface px-3 py-2 text-navy">
                <span className="text-[10px] font-bold uppercase text-navy/60">Seller</span>
                <br />
                {meta.seller_response}
              </p>
            ) : (
              <p className="mt-2 text-xs text-muted">Waiting for seller response on Yike.</p>
            )}
          </li>
        );
      })}
    </ul>
  );
}