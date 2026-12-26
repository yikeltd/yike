import { NextResponse } from "next/server";
import { getSession, isEmailVerified } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { isLaunchFeatureVisible } from "@/lib/launch-mode";
import { isAgentRole } from "@/lib/agent-tiers";
import { precheckNewActiveListing } from "@/lib/monetization/listing-precheck";
import {
  assertCanCreateListing,
  ensurePendingManualSellerVerification,
} from "@/lib/seller-trust";
import { mustVerifyWhatsappBeforeListing } from "@/lib/whatsapp-verification/profile";
import { WHATSAPP_VERIFY_COPY } from "@/lib/whatsapp-verification/copy";
import {
  buildElectronicsInsertPayload,
  parseElectronicsCreateBody,
} from "@/lib/marketplace/listings";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isLaunchFeatureVisible("electronics_marketplace")) {
    return NextResponse.json({ error: "Electronics marketplace is not enabled" }, { status: 403 });
  }

  const user = await getSession();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }

  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select(
      `role, email_verified, phone_verified, is_banned, listing_limit, subscription_plan_code, whatsapp_verification_status, whatsapp_verified_at, verification_status, phone, full_name, whatsapp, email`
    )
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return NextResponse.json({ error: "Profile not found" }, { status: 403 });
  }

  const createGate = assertCanCreateListing({
    ...profile,
    email_verified:
      isEmailVerified(user, { email_verified: profile.email_verified }) ||
      Boolean(profile.email_verified),
  });
  if (!createGate.ok) {
    return NextResponse.json(
      { error: createGate.error, code: createGate.code },
      { status: createGate.code === "phone_verification_required" ? 403 : 400 }
    );
  }

  if (mustVerifyWhatsappBeforeListing(profile)) {
    return NextResponse.json(
      { error: WHATSAPP_VERIFY_COPY.listingPrompt, code: "whatsapp_verification_required" },
      { status: 403 }
    );
  }

  if (profile.is_banned || !isAgentRole(profile.role)) {
    return NextResponse.json({ error: "Complete seller setup before listing." }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const id = body.id != null ? String(body.id) : null;
  const input = parseElectronicsCreateBody(body);
  if (!input) {
    return NextResponse.json({ error: "Missing required electronics fields" }, { status: 400 });
  }

  const payload = buildElectronicsInsertPayload(user.id, input, "pending");

  if (id) {
    const { data: existing } = await supabase
      .from("properties")
      .select("id, agent_id, asset_type, status")
      .eq("id", id)
      .maybeSingle();

    if (!existing || existing.agent_id !== user.id) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    if (existing.asset_type && existing.asset_type !== "ELECTRONICS") {
      return NextResponse.json({ error: "Not an electronics listing" }, { status: 400 });
    }

    const { error: updateError } = await admin
      .from("properties")
      .update({ ...payload, status: existing.status === "approved" ? "approved" : "pending" })
      .eq("id", id);

    if (updateError) {
      return NextResponse.json({ error: "Could not update listing" }, { status: 500 });
    }
    return NextResponse.json({ ok: true, listingId: id });
  }

  const capacityGate = await precheckNewActiveListing(admin, user.id, profile);
  if (!capacityGate.ok) {
    return NextResponse.json(
      { error: capacityGate.message },
      { status: capacityGate.httpStatus }
    );
  }

  const { data, error } = await supabase
    .from("properties")
    .insert(payload)
    .select("id, slug, status")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await ensurePendingManualSellerVerification(admin, user.id, {
    ...profile,
    email: profile.email ?? user.email ?? null,
  }).catch((err) => {
    console.error("[electronics-create] seller queue failed", err);
  });

  return NextResponse.json({ ok: true, listing: data }, { status: 201 });
}