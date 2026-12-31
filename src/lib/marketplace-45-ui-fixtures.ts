/**
 * UI fixtures mirroring scripts/seed-marketplace-45.ts — no database writes.
 */

import type { Profile, Property } from "@/types/database";
import {
  MARKETPLACE_45_NAMESPACE,
  SEED_45_SELLERS,
  buildMarketplace45Catalog,
} from "../../scripts/lib/marketplace-45-catalog";

function daysFromNow(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString();
}

function daysAgo(n: number): string {
  return new Date(Date.now() - n * 86_400_000).toISOString();
}

const AGENT_BY_ID: Record<string, Profile> = Object.fromEntries(
  SEED_45_SELLERS.map((s) => [
    s.id,
    {
      id: s.id,
      full_name: s.full_name,
      email: s.email,
      phone: s.phone,
      whatsapp: s.phone,
      username: null,
      phone_verified: true,
      email_verified: true,
      avatar_url: null,
      role: "agent_verified",
      verification_status: "approved",
      verified_badge: false,
      is_verified_agent: false,
      trust_score: 70,
      agent_type: s.agent_type,
      account_type: s.account_type,
      listing_limit: null,
      ranking_score: 80,
      is_banned: false,
      plan: "free",
      plan_expires_at: null,
      created_at: "2026-01-01",
    } satisfies Profile,
  ]),
);

function baseFields(opts: {
  id: string;
  slug: string;
  agent: Profile;
  title: string;
  description: string;
  price: number;
  state: string;
  city: string;
  area: string;
  media_urls: string[];
  boosted: boolean;
  daysAgo: number;
  asset_type: "PROPERTY" | "VEHICLE" | "ELECTRONICS";
}): Property {
  const boostUntil = opts.boosted ? daysFromNow(21) : null;
  return {
    id: opts.id,
    slug: opts.slug,
    slug_locked: false,
    seo_title: null,
    seo_description: null,
    agent_id: opts.agent.id,
    agent: opts.agent,
    asset_type: opts.asset_type,
    title: opts.title,
    description: opts.description,
    price: opts.price,
    state: opts.state,
    city: opts.city,
    area: opts.area,
    address_hint: null,
    landmark: null,
    media_urls: opts.media_urls,
    video_url: null,
    status: "approved",
    is_featured: opts.boosted,
    featured_until: boostUntil,
    is_boosted: opts.boosted,
    boosted_until: boostUntil,
    boost_score: opts.boosted ? 40 : 0,
    sponsored_status: opts.boosted ? "boosted" : "none",
    is_verified_listing: false,
    views_count: 12 + opts.daysAgo,
    contact_clicks: 0,
    expires_at: daysFromNow(120),
    created_at: daysAgo(opts.daysAgo + 1),
    updated_at: daysAgo(opts.daysAgo),
    listing_type: "sale",
    property_type: null,
    bedrooms: 0,
    bathrooms: 0,
    toilets: 0,
    payment_period: "total",
    attributes: {
      is_demo: true,
      is_sample: true,
      seed_namespace: MARKETPLACE_45_NAMESPACE,
      ui_fixture: true,
    },
    extras: {},
  };
}

let cached: {
  properties: Property[];
  vehicles: Property[];
  electronics: Property[];
} | null = null;

export function getMarketplace45FixturePools() {
  if (cached) return cached;
  const catalog = buildMarketplace45Catalog();
  cached = {
    properties: catalog.properties.map((p, i) => ({
      ...baseFields({
        id: p.id,
        slug: p.slug,
        agent: AGENT_BY_ID[p.sellerId] ?? AGENT_BY_ID[SEED_45_SELLERS[0]!.id]!,
        title: p.title,
        description: p.description,
        price: p.price,
        state: p.loc.state,
        city: p.loc.city,
        area: p.loc.area,
        media_urls: p.images,
        boosted: p.boosted,
        daysAgo: i % 10,
        asset_type: "PROPERTY",
      }),
      listing_type: p.listing_type,
      property_type: p.property_type,
      bedrooms: p.bedrooms,
      bathrooms: p.bathrooms,
      toilets: p.bathrooms,
      payment_period: p.payment_period,
    })),
    vehicles: catalog.vehicles.map((v, i) => ({
      ...baseFields({
        id: v.id,
        slug: v.slug,
        agent: AGENT_BY_ID[v.sellerId] ?? AGENT_BY_ID[SEED_45_SELLERS[1]!.id]!,
        title: v.title,
        description: v.description,
        price: v.price,
        state: v.loc.state,
        city: v.loc.city,
        area: v.loc.area,
        media_urls: v.images,
        boosted: v.boosted,
        daysAgo: i % 10,
        asset_type: "VEHICLE",
      }),
      auto_category: v.auto_category,
      make: v.make,
      model: v.model,
      year: v.year,
      transmission: v.transmission,
      fuel_type: v.fuel_type,
      mileage: v.mileage,
      vehicle_condition: v.vehicle_condition,
    })),
    electronics: catalog.electronics.map((e, i) => ({
      ...baseFields({
        id: e.id,
        slug: e.slug,
        agent: AGENT_BY_ID[e.sellerId] ?? AGENT_BY_ID[SEED_45_SELLERS[3]!.id]!,
        title: e.title,
        description: e.description,
        price: e.price,
        state: e.loc.state,
        city: e.loc.city,
        area: e.loc.area,
        media_urls: e.images,
        boosted: e.boosted,
        daysAgo: i % 10,
        asset_type: "ELECTRONICS",
      }),
      listing_type: "sale",
      property_type: e.product_category,
      condition: e.item_condition,
      make: e.brand,
      model: e.model,
      attributes: {
        is_demo: true,
        is_sample: true,
        seed_namespace: MARKETPLACE_45_NAMESPACE,
        ui_fixture: true,
        vertical: "electronics",
        product_category: e.product_category,
        brand: e.brand,
        model: e.model,
        warranty: e.warranty,
      },
    })),
  };
  return cached;
}

export function getMarketplace45Properties(): Property[] {
  return getMarketplace45FixturePools().properties;
}

export function getMarketplace45Vehicles(): Property[] {
  return getMarketplace45FixturePools().vehicles;
}

export function getMarketplace45Electronics(): Property[] {
  return getMarketplace45FixturePools().electronics;
}