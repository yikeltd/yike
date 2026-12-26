"use client";

import { useState } from "react";
import {
  ShieldCheck,
  CheckCircle2,
  ShieldAlert,
  Lock,
  Info,
  X,
  Award,
} from "lucide-react";
import { cn, isVerifiedAgent } from "@/lib/utils";
import type { Property } from "@/types/database";

export type VehicleTrustIndicatorType =
  | "vin"
  | "inspection"
  | "accident_free"
  | "dealer"
  | "escrow";

export interface VehicleTrustIndicatorItem {
  id: VehicleTrustIndicatorType;
  label: string;
  shortLabel: string;
  description: string;
  icon: typeof ShieldCheck;
  badgeClass: string;
  active: boolean;
}

export function getVehicleTrustIndicators(vehicle: Property | {
  is_verified_listing?: boolean;
  agent?: unknown;
  extras?: Record<string, unknown> | null;
}): VehicleTrustIndicatorItem[] {
  const agent = vehicle.agent as Parameters<typeof isVerifiedAgent>[0] | null | undefined;
  const extras = (vehicle.extras as Record<string, unknown> | null) || {};
  const vinVerified = Boolean(extras.vin_verified);
  const inspected = Boolean(extras.inspection_passed);
  const accidentFreeVerified = Boolean(
    extras.accident_free_verified || extras.history_report_verified
  );
  const dealerVerified = agent ? isVerifiedAgent(agent) : false;
  const escrowReady = Boolean(extras.escrow_ready);

  return [
    {
      id: "vin",
      label: "VIN & Title Verified",
      shortLabel: "VIN Verified",
      description:
        "Chassis VIN was checked against import and title records as part of a Yike verification record.",
      icon: ShieldCheck,
      badgeClass:
        "bg-blue-50 text-blue-900 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800",
      active: vinVerified,
    },
    {
      id: "inspection",
      label: "Mechanic Inspection on File",
      shortLabel: "Inspection Verified",
      description:
        "A Yike-accredited inspection report is on file for this listing — not seller marketing copy.",
      icon: CheckCircle2,
      badgeClass:
        "bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800",
      active: inspected,
    },
    {
      id: "accident_free",
      label: "History Report Verified",
      shortLabel: "History Verified",
      description:
        "Accident and flood history were reviewed as part of a verification record tied to this listing.",
      icon: ShieldAlert,
      badgeClass:
        "bg-purple-50 text-purple-900 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800",
      active: accidentFreeVerified,
    },
    {
      id: "dealer",
      label: "Verified Auto Showroom",
      shortLabel: "Verified Dealer",
      description:
        "Seller identity and showroom details passed Yike’s agent verification checks.",
      icon: Award,
      badgeClass:
        "bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/50 dark:text-gold dark:border-amber-800",
      active: dealerVerified,
    },
    {
      id: "escrow",
      label: "Yike Auto Escrow Ready",
      shortLabel: "Escrow Ready",
      description:
        "Escrow is available for this listing when enabled on the platform — confirm with the seller before paying.",
      icon: Lock,
      badgeClass:
        "bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/50 dark:text-gold dark:border-amber-700",
      active: escrowReady,
    },
  ];
}

export function VehicleTrustIndicators({
  vehicle,
  className,
}: {
  vehicle: Property | {
    is_verified_listing?: boolean;
    agent?: unknown;
    extras?: Record<string, unknown> | null;
  };
  className?: string;
}) {
  const indicators = getVehicleTrustIndicators(vehicle);
  const activeIndicators = indicators.filter((i) => i.active);
  const [selected, setSelected] = useState<VehicleTrustIndicatorItem | null>(null);

  if (activeIndicators.length === 0) return null;

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-black uppercase tracking-wider text-navy/70 dark:text-white/70">
          Automotive Trust & Verification
        </h4>
        <span className="text-[10px] font-semibold text-navy/40 dark:text-white/40">
          Tap badge for details
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {activeIndicators.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelected(item)}
              className={cn(
                "group pressable inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all shadow-xs hover:scale-[1.02] active:scale-95",
                item.badgeClass
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{item.shortLabel}</span>
              <Info className="h-3 w-3 opacity-60 group-hover:opacity-100" />
            </button>
          );
        })}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-navy/70 p-4 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-navy p-6 shadow-2xl space-y-4 border border-navy/10 dark:border-white/10 animate-in slide-in-from-bottom-4 duration-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className={cn("p-2 rounded-2xl border", selected.badgeClass)}>
                  <selected.icon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-base font-black text-navy dark:text-white">
                    {selected.label}
                  </h3>
                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wide">
                    Backed by verification record
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 dark:bg-white/10 text-navy dark:text-white hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-navy/80 dark:text-white/80">
              {selected.description}
            </p>

            <button
              type="button"
              onClick={() => setSelected(null)}
              className="w-full rounded-2xl bg-[#031B4E] py-3 text-xs font-black text-white hover:bg-navy/90"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}