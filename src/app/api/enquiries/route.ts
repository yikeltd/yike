import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { tryCreateAdminClient } from "@/lib/supabase/admin";
import { jsonError } from "@/lib/api/http";
import { submitMessageListingEnquiry } from "@/lib/listing-enquiries/submit";
import { enquiryMessageError } from "@/lib/listing-enquiries/validation";
import type { BuyerListingEnquiry } from "@/lib/listing-enquiries/types";
import { isActionRateLimited } from "@/lib/api/rate-limit";

export const runtime = "nodejs";

export async function GET() {
  const supabase = await createClient();
  if (!supabase) {
    return jsonError("Service unavailable", 503);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return jsonError("Sign in to view your enquiries.", 401);
  }

  const { data, error } = await supabase
    .from("listing_leads")
    .select(
      "id, listing_id, seller_id, lead_type, status, created_at, updated_at, metadata, listing:properties(id, title, slug, asset_type, city, area)"
    )
    .eq("lead_user_id", user.id)
    .eq("lead_type", "message")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    if (/policy|permission|row-level/i.test(error.message)) {
      const admin = tryCreateAdminClient();
      if (!admin) return jsonError("Service unavailable", 503);
      const { data: rows, error: adminErr } = await admin
        .from("listing_leads")
        .select(
          "id, listing_id, seller_id, lead_type, status, created_at, updated_at, metadata, listing:properties(id, title, slug, asset_type, city, area)"
        )
        .eq("lead_user_id", user.id)
        .eq("lead_type", "message")
        .order("created_at", { ascending: false })
        .limit(50);
      if (adminErr) return jsonError("Could not load enquiries.", 503);
      return NextResponse.json({ enquiries: (rows ?? []) as unknown as BuyerListingEnquiry[] });
    }
    return jsonError("Could not load enquiries.", 503);
  }

  return NextResponse.json({ enquiries: (data ?? []) as unknown as BuyerListingEnquiry[] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return jsonError("Service unavailable", 503);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return jsonError("Sign in to send a written enquiry.", 401);
  }

  let body: Record<string, unknown> = {};
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid request", 400);
  }

  const listingId = String(body.listingId ?? "").trim();
  const agentId = String(body.agentId ?? "").trim();
  const message = String(body.message ?? "");

  const msgErr = enquiryMessageError(message);
  if (msgErr) return jsonError(msgErr, 400);
  if (!listingId || !agentId) return jsonError("Invalid request", 400);

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";
  const admin = tryCreateAdminClient();
  if (!admin) {
    return jsonError("Service unavailable", 503);
  }

  const limited = await isActionRateLimited(admin, `enquiry:${user.id}:${ip}`, "message_enquiry", {
    max: 8,
    windowMs: 60 * 60_000,
  });
  if (limited) {
    return jsonError("Too many enquiries. Try again later.", 429);
  }

  const result = await submitMessageListingEnquiry(supabase, admin, {
    buyerUserId: user.id,
    listingId,
    agentId,
    message,
    sourcePage: body.sourcePage ? String(body.sourcePage) : undefined,
    placement: body.placement ? String(body.placement) : undefined,
  });

  if (!result.ok) {
    return jsonError(result.message, result.status);
  }

  return NextResponse.json({
    ok: true,
    enquiryId: result.enquiryId,
    yikeReference: result.yikeReference,
    leadPersisted: true,
  });
}