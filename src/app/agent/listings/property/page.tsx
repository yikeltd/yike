import { redirect } from "next/navigation";
import Link from "next/link";
import { requireAgentLister } from "@/lib/auth";
import {
  mustCompleteSellerVerification,
  SELLER_VERIFY_PATH,
} from "@/lib/seller-trust";
import { ListingEngine } from "@/components/listing-engine/listing-engine";
import { ListingFormErrorBoundary } from "@/components/agent/listing-form-error-boundary";
import { SellerFlowShell } from "@/components/agent/seller-flow-shell";
import { loadListingEngineCapacityProps } from "@/lib/monetization/listing-engine-props";

export const metadata = {
  title: "List Property | Yike Marketplace",
  description: "Create a property listing on Yike with guided photos, pricing, and location.",
};

export default async function PropertyListingPage() {
  const { user, profile } = await requireAgentLister("/agent/verify", {
    skipProfileSetup: true,
  });

  if (mustCompleteSellerVerification(profile)) {
    redirect(SELLER_VERIFY_PATH);
  }

  const capacity = await loadListingEngineCapacityProps(user.id);

  return (
    <SellerFlowShell
      eyebrow="Property"
      title="New listing"
      description="Add photos and details — your listing goes to review when you publish."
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
      <ListingFormErrorBoundary>
        <ListingEngine
          categoryId="property"
          agentId={user.id}
          {...capacity}
        />
      </ListingFormErrorBoundary>
    </SellerFlowShell>
  );
}