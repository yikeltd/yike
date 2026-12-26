import type { Metadata } from "next";
import { LoadTestingDashboard } from "@/components/developers/load-testing-dashboard";

export const metadata: Metadata = {
  title: "Load Testing Center & Stress Simulator | Yike Developer Platform",
  description:
    "Developer portal UI mock for load and stress scenarios — not live production performance data.",
};

export default function DeveloperLoadTestingPage() {
  return (
    <main>
      <LoadTestingDashboard />
    </main>
  );
}
