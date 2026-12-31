import { redirect } from "next/navigation";

export const metadata = {
  title: "New Listing | Yike",
  description: "Create a listing on Yike Marketplace.",
};

/** Legacy entry — canonical create flow is category chooser + ListingEngine. */
export default function NewListingPage() {
  redirect("/agent/listings/choose");
}