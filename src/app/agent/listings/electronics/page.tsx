import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { ListingEngine } from "@/components/listing-engine/listing-engine";
import { isLaunchFeatureVisible } from "@/lib/launch-mode";
import { loadListingEngineCapacityProps } from "@/lib/monetization/listing-engine-props";

export default async function ElectronicsListingPage() {
  if (!isLaunchFeatureVisible("electronics_marketplace")) notFound();

  const user = await requireAuth("/auth/login?next=/agent/listings/electronics");
  const capacity = await loadListingEngineCapacityProps(user.id);

  return (
    <ListingEngine
      categoryId="electronics"
      agentId={user.id}
      listingCapacityLimit={capacity.listingCapacityLimit}
      activeListingCount={capacity.activeListingCount}
    />
  );
}