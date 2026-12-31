import { redirect } from "next/navigation";
import { isLaunchFeatureVisible } from "@/lib/launch-mode";

export const metadata = {
  title: "List a Vehicle | Yike",
  description: "Create a vehicle listing on Yike Marketplace.",
};

export default function NewVehicleListingPage() {
  if (!isLaunchFeatureVisible("vehicle_marketplace")) {
    redirect("/agent/listings/choose");
  }
  redirect("/agent/listings/vehicle");
}