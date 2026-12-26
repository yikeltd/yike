import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isLaunchFeatureVisible } from "@/lib/launch-mode";
import { getElectronicsByIdOrSlug } from "@/lib/marketplace/listings";
import { ElectronicsDetailExperience } from "@/components/marketplace/electronics-detail-experience";
import { ListingUnavailable } from "@/components/property/listing-unavailable";
import { getSession, getProfile, isAdmin } from "@/lib/auth";
import { canPreviewOwnerListing, isListingPubliclyActive } from "@/lib/listing-lifecycle";

type Props = { params: Promise<{ slug: string }> };

export default async function ElectronicsDetailPage({ params }: Props) {
  if (!isLaunchFeatureVisible("electronics_marketplace")) notFound();
  const { slug } = await params;
  const supabase = await createClient();
  if (!supabase) notFound();

  const listing = await getElectronicsByIdOrSlug(supabase, slug);
  if (!listing) notFound();

  const viewer = await getSession();
  const viewerProfile = viewer ? await getProfile(viewer.id) : null;
  const viewerCtx = viewer
    ? { userId: viewer.id, isAdmin: viewerProfile ? isAdmin(viewerProfile.role) : false }
    : null;
  const isPubliclyVisible = isListingPubliclyActive(listing);
  const previewMode =
    !isPubliclyVisible && canPreviewOwnerListing(listing, viewerCtx);

  if (!isPubliclyVisible && !previewMode) {
    return (
      <ListingUnavailable
        property={listing}
        reason={
          new Date(listing.expires_at) <= new Date() ? "expired" : "unpublished"
        }
      />
    );
  }

  return (
    <ElectronicsDetailExperience listing={listing} agent={listing.agent ?? undefined} />
  );
}