"use client";

import { DeveloperSubnav } from "./developer-subnav";
import { ConcurrentUsersCard } from "./load/concurrent-users-card";
import { TrafficSimulatorConsole } from "./load/traffic-simulator-console";
import { StressTestResultsChart } from "./load/stress-test-results-chart";
import { Users, ShieldCheck } from "lucide-react";

export function LoadTestingDashboard() {
  return (
    <div className="min-h-[100dvh] bg-[#f7f9fc] dark:bg-[#021433] text-navy dark:text-white py-8 px-4 sm:px-6 select-none">
      <div className="mx-auto max-w-6xl space-y-8">
        <p className="rounded-2xl border border-amber-300/80 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-100">
          Simulation only — metrics, RPS figures and “benchmark passed” badges on this page are design
          placeholders for the developer portal. They are not live production load-test results for
          yike.ng.
        </p>

        {/* HEADER & SUBNAV */}
        <div className="space-y-4">
          <DeveloperSubnav />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-navy dark:text-white flex items-center gap-2">
                <Users className="h-6 w-6 text-gold" />
                Load Testing Center & Stress Simulator
              </h1>
              <p className="text-xs text-navy/60 dark:text-white/60 mt-1">
                Interactive UI mock for capacity planning — not a live observability dashboard.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-2xl bg-slate-500/10 border border-slate-400/30 px-3.5 py-2 text-xs font-black text-slate-600 dark:text-slate-300 shrink-0">
              <ShieldCheck className="h-4 w-4" aria-hidden />
              <span>Sample benchmark UI</span>
            </div>
          </div>
        </div>

        {/* 1. STRESS TEST SATURATION CHARTS */}
        <StressTestResultsChart />

        {/* 2. CONCURRENT USERS SCALE CARDS */}
        <ConcurrentUsersCard />

        {/* 3. TRAFFIC SIMULATOR CONSOLE */}
        <TrafficSimulatorConsole />

      </div>
    </div>
  );
}
