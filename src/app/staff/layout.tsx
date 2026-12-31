import type { Metadata, Viewport } from "next";
import { brandAsset } from "@/lib/brand-assets";
import { brand, colors, crewBrand } from "@/lib/design/tokens";
import { STAFF_APP_MANIFEST_PATH } from "@/lib/admin/staff-app";

export const metadata: Metadata = {
  title: crewBrand.name,
  description: "Yike Crew — internal operations for Yike staff",
  applicationName: crewBrand.name,
  manifest: STAFF_APP_MANIFEST_PATH,
  robots: { index: false, follow: false },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: crewBrand.name,
  },
  icons: {
    icon: [
      {
        url: brandAsset("/icons/android-chrome-192.png"),
        sizes: "192x192",
        type: "image/png",
      },
      {
        url: brandAsset("/icons/android-chrome-512.png"),
        sizes: "512x512",
        type: "image/png",
      },
    ],
    apple: [
      {
        url: brandAsset("/icons/android-chrome-192.png"),
        sizes: "192x192",
        type: "image/png",
      },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: colors.navy,
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function StaffAppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-staff-app="true" className="min-h-[100dvh] bg-navy text-white">
      <div className="sr-only">{brand.name} {crewBrand.name}</div>
      {children}
    </div>
  );
}
