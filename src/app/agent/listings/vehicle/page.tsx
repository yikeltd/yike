import { redirect } from "next/navigation";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAgentLister } from "@/lib/auth";
import {
  mustCompleteSellerVerification,
  SELLER_VERIFY_PATH,
} from "@/lib/seller-trust";
import { isLaunchFeatureVisible } from "@/lib/launch-mode";
import { ListingEngine } from "@/components/listing-engine/listing-engine";
import { SellerFlowShell } from "@/components/agent/seller-flow-shell";
import { loadListingEngineCapacityProps } from "@/lib/monetization/listing-engine-props";

export const metadata = {
  title: "List Vehicle | Yike Marketplace",
  description: "Create a vehicle listing on Yike with guided photos, pricing, and specifications.",
};

export default async function VehicleListingPage() {
  if (!isLaunchFeatureVisible("vehicle_marketplace")) {
    notFound();
  }

  const { user, profile } = await requireAgentLister("/agent/verify", {
    skipProfileSetup: true,
  });

  if (mustCompleteSellerVerification(profile)) {
    redirect(SELLER_VERIFY_PATH);
  }

  const capacity = await loadListingEngineCapacityProps(user.id);

  return (
    <SellerFlowShell
      eyebrow="Vehicle"
      title="New listing"
      description="Add photos and vehicle details — your listing goes to review when you publish."
      backHref="/agent/listings/choose"
      backLabel="Choose category"
      actions={
        <Link
          href="/agent/listings"
          className="pressable text-sm font-semibold text-navy/55 hover:text-navy"
        >
          My listings
        </Link>
      }
    >
      <ListingEngine categoryId="vehicle" agentId={user.id} {...capacity} />
    </SellerFlowShell>
  );
}