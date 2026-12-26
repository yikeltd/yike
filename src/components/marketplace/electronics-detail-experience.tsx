"use client";

import Image from "next/image";
import { useState } from "react";
import type { Property } from "@/types/database";
import { cn, formatPrice } from "@/lib/utils";
import { ListingSaveButton } from "@/components/marketplace/listing-save-button";
import { ListingMessageEnquiry } from "@/components/marketplace/listing-message-enquiry";
import { openWhatsAppLead, trackLeadAndRedirect } from "@/lib/leads/client";
import { listingPath } from "@/lib/marketplace/listing-path";

type Props = {
  listing: Property;
  agent?: Property["agent"];
};

export function ElectronicsDetailExperience({ listing, agent }: Props) {
  const [chatLoading, setChatLoading] = useState(false);
  const photos = listing.media_urls?.length ? listing.media_urls : ["/images/logo.webp"];
  const attrs =
    listing.attributes && typeof listing.attributes === "object"
      ? (listing.attributes as Record<string, unknown>)
      : {};

  async function handleWhatsApp() {
    if (!agent?.id) return;
    setChatLoading(true);
    const href = listingPath(listing);
    const result = await trackLeadAndRedirect({
      listingId: listing.id,
      agentId: agent.id,
      leadType: "whatsapp",
      sourcePage: href,
      placement: "detail",
      agentName: agent.full_name ?? "Seller",
      title: listing.title,
      area: listing.area,
      city: listing.city,
      price: Number(listing.price),
      paymentPeriod: "total",
      listingType: "sale",
      propertyType: listing.property_type,
      whatsapp: agent.whatsapp,
      phone: agent.phone,
    });
    setChatLoading(false);
    if (result.ok && result.redirectUrl) {
      if (result.leadPersisted === false) {
        window.alert(
          "WhatsApp will open, but we could not record this enquiry on Yike. Try a written enquiry below."
        );
      }
      openWhatsAppLead(result);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-3 py-6 lg:grid lg:grid-cols-12 lg:gap-8">
      <div className="lg:col-span-8 space-y-4">
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-surface">
          <Image src={photos[0]} alt={listing.title} fill className="object-cover" priority />
        </div>
        <h1 className="text-2xl font-bold text-navy">{listing.title}</h1>
        <p className="text-xl font-bold text-gold-dark">{formatPrice(Number(listing.price), "total", "sale")}</p>
        <p className="text-sm text-muted">
          {[listing.area, listing.city, listing.state].filter(Boolean).join(", ")}
        </p>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <Spec label="Brand" value={listing.make ?? String(attrs.brand ?? "—")} />
          <Spec label="Model" value={listing.model ?? String(attrs.model ?? "—")} />
          <Spec label="Condition" value={listing.condition ?? "—"} />
          <Spec label="Category" value={listing.property_type?.replace(/_/g, " ") ?? "—"} />
          <Spec label="Warranty" value={String(attrs.warranty ?? "—")} />
        </dl>
        {listing.description ? (
          <p className="text-sm leading-relaxed text-navy/90 whitespace-pre-wrap">{listing.description}</p>
        ) : null}
      </div>
      <div className="mt-6 lg:col-span-4 lg:mt-0 space-y-4">
        <ListingSaveButton listingId={listing.id} className="w-full" />
        <button
          type="button"
          disabled={chatLoading || !agent?.id}
          onClick={() => void handleWhatsApp()}
          className={cn(
            "w-full rounded-xl bg-navy py-3 text-sm font-bold text-white",
            chatLoading && "opacity-60"
          )}
        >
          {chatLoading ? "Opening…" : "WhatsApp seller"}
        </button>
        {agent?.id ? (
          <ListingMessageEnquiry
            listingId={listing.id}
            agentId={agent.id}
            sourcePage={listingPath(listing)}
            placement="detail_sidebar"
          />
        ) : null}
      </div>
    </div>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border px-3 py-2">
      <dt className="text-[10px] font-bold uppercase text-muted">{label}</dt>
      <dd className="font-semibold capitalize text-navy">{value}</dd>
    </div>
  );
}