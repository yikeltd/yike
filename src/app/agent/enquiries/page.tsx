import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import { BuyerEnquiriesClient } from "@/components/agent/buyer-enquiries-client";

export default async function BuyerEnquiriesPage() {
  await requireAuth("/auth/login?next=/agent/enquiries");

  return (
    <div className="space-y-6 pt-4">
      <div>
        <Link href="/agent" className="text-sm font-semibold text-gold-dark">
          ← Account
        </Link>
        <h1 className="mt-2 text-xl font-bold text-navy">My enquiries</h1>
        <p className="text-sm text-muted">
          Written messages you sent on listings. WhatsApp and call taps are tracked separately for
          sellers — only persisted enquiries show here.
        </p>
      </div>
      <BuyerEnquiriesClient />
    </div>
  );
}