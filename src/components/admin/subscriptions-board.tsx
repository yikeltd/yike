"use client";

import { useCallback, useEffect, useState } from "react";
import { formatPrice } from "@/lib/utils";
import { cn } from "@/lib/utils";

type SubRow = {
  id: string;
  status: string;
  starts_at: string | null;
  expires_at: string | null;
  founding_price_locked: boolean;
  plan?: { name: string; plan_code: string; monthly_price: number } | null;
  profile?: { full_name?: string; email?: string; company_name?: string } | null;
};

type Metrics = {
  activeSubscribers: number;
  mrr: number;
  expiringSoon: number;
  subscriptionRevenue30d: number;
  starterAccounts?: number;
  starterAtCap?: number;
  paidUpgrades30d?: number;
};

type MonetizationSnapshot = {
  policy: {
    phase: "growth" | "monetized";
    growth_free_listing_cap: number;
    monetized_free_listing_cap: number;
    threshold_paid_sellers: number;
    threshold_active_listings: number;
    activated_at: string | null;
    activation_trigger: string | null;
    activation_evidence: Record<string, unknown> | null;
  };
  metrics: {
    activeListings: number;
    distinctPaidSellersWithActiveListings: number;
    thresholdPaidSellers: number;
    thresholdActiveListings: number;
    phase: "growth" | "monetized";
  };
};

export function SubscriptionsBoard() {
  const [tab, setTab] = useState("active");
  const [rows, setRows] = useState<SubRow[]>([]);
  const [tabs, setTabs] = useState<Array<{ id: string; label: string }>>([]);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [monetization, setMonetization] = useState<MonetizationSnapshot | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/admin/subscriptions?status=${tab}`);
    const data = (await res.json()) as {
      subscriptions?: SubRow[];
      tabs?: Array<{ id: string; label: string }>;
      metrics?: Metrics;
      monetization?: MonetizationSnapshot;
    };
    setLoading(false);
    setRows(data.subscriptions ?? []);
    setTabs(data.tabs ?? []);
    setMetrics(data.metrics ?? null);
    setMonetization(data.monetization ?? null);
  }, [tab]);

  useEffect(() => {
    void load();
  }, [load]);

  const money = (n: number) => formatPrice(n, "total", "rent");

  return (
    <div className="space-y-6">
      {monetization ? (
        <div className="rounded-xl border border-border bg-white px-4 py-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-navy">Marketplace monetisation phase</p>
            <span
              className={cn(
                "rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide",
                monetization.policy.phase === "growth"
                  ? "bg-emerald-50 text-emerald-800"
                  : "bg-amber-50 text-amber-900",
              )}
            >
              {monetization.policy.phase}
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-sm">
            <MonetizationStat
              label="Free listing cap (growth / monetised)"
              value={`${monetization.policy.growth_free_listing_cap} / ${monetization.policy.monetized_free_listing_cap}`}
            />
            <MonetizationStat
              label="Active listings (platform)"
              value={`${monetization.metrics.activeListings} / ${monetization.metrics.thresholdActiveListings}`}
            />
            <MonetizationStat
              label="Paid sellers with listings"
              value={`${monetization.metrics.distinctPaidSellersWithActiveListings} / ${monetization.metrics.thresholdPaidSellers}`}
            />
            <MonetizationStat
              label="Activated"
              value={
                monetization.policy.activated_at
                  ? `${monetization.policy.activation_trigger ?? "—"} · ${new Date(monetization.policy.activated_at).toLocaleString("en-NG")}`
                  : "Not yet — growth phase"
              }
            />
          </div>
          {monetization.policy.activation_evidence ? (
            <pre className="max-h-32 overflow-auto rounded-lg bg-slate-50 p-2 text-xs text-slate-700">
              {JSON.stringify(monetization.policy.activation_evidence, null, 2)}
            </pre>
          ) : null}
        </div>
      ) : null}

      {metrics ? (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-white px-4 py-3">
              <p className="text-xs text-muted">Subscription revenue (30d)</p>
              <p className="text-xl font-bold text-navy">{money(metrics.subscriptionRevenue30d)}</p>
            </div>
            <div className="rounded-xl border border-border bg-white px-4 py-3">
              <p className="text-xs text-muted">Active subscribers</p>
              <p className="text-xl font-bold text-navy">{metrics.activeSubscribers}</p>
            </div>
            <div className="rounded-xl border border-border bg-white px-4 py-3">
              <p className="text-xs text-muted">MRR</p>
              <p className="text-xl font-bold text-navy">{money(metrics.mrr)}</p>
            </div>
            <div className="rounded-xl border border-border bg-white px-4 py-3">
              <p className="text-xs text-muted">Renewals due (7d)</p>
              <p className="text-xl font-bold text-navy">{metrics.expiringSoon}</p>
            </div>
          </div>
          {metrics.starterAccounts != null ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-border bg-white px-4 py-3">
                <p className="text-xs text-muted">Starter accounts</p>
                <p className="text-xl font-bold text-navy">{metrics.starterAccounts}</p>
              </div>
              <div className="rounded-xl border border-border bg-white px-4 py-3">
                <p className="text-xs text-muted">Starter at listing cap</p>
                <p className="text-xl font-bold text-navy">{metrics.starterAtCap ?? 0}</p>
              </div>
              <div className="rounded-xl border border-border bg-white px-4 py-3">
                <p className="text-xs text-muted">Paid upgrades (30d)</p>
                <p className="text-xl font-bold text-navy">{metrics.paidUpgrades30d ?? 0}</p>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      <nav className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-semibold",
              tab === t.id ? "bg-navy text-white" : "bg-surface text-muted"
            )}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {loading ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted">No subscriptions in this tab.</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((row) => (
            <li key={row.id} className="rounded-xl border border-border bg-white p-4">
              <p className="font-semibold text-navy">
                {row.profile?.company_name || row.profile?.full_name || "Seller"}
              </p>
              <p className="text-xs text-muted">
                {row.plan?.name} · {money(row.plan?.monthly_price ?? 0)} · {row.status}
              </p>
              {row.expires_at ? (
                <p className="mt-1 text-xs text-muted">
                  Expires {new Date(row.expires_at).toLocaleDateString("en-NG")}
                </p>
              ) : null}
              {row.founding_price_locked ? (
                <p className="mt-1 text-xs font-medium text-gold">Founding pricing</p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function MonetizationStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border/60 px-3 py-2">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 font-semibold text-navy">{value}</p>
    </div>
  );
}
