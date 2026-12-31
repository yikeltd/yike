import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { tryCreateAdminClient } from "@/lib/supabase/admin";
import { jsonError } from "@/lib/api/http";
import { canListProperties } from "@/lib/agent-tiers";
import { recordSellerEnquiryResponse } from "@/lib/listing-enquiries/respond";
import type { Profile } from "@/types/database";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return jsonError("Service unavailable", 503);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return jsonError("Sign in required", 401);
  }

  let body: { leadId?: string; response?: string } = {};
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid request", 400);
  }

  const leadId = String(body.leadId ?? "").trim();
  const response = String(body.response ?? "");
  if (!leadId || !response.trim()) {
    return jsonError("Invalid request", 400);
  }

  const admin = tryCreateAdminClient();
  if (!admin) {
    return jsonError("Service unavailable", 503);
  }

  const { data: profileRow } = await admin
    .from("profiles")
    .select("id, role, subscription_plan_code, lead_insights_until")
    .eq("id", user.id)
    .single();

  if (!profileRow || !canListProperties(profileRow as Profile)) {
    return jsonError("Lister account required", 403);
  }

  const result = await recordSellerEnquiryResponse(admin, {
    sellerId: user.id,
    leadId,
    responseText: response,
  });

  if (!result.ok) {
    return jsonError(result.error ?? "Could not save response.", 400);
  }

  return NextResponse.json({
    ok: true,
    notificationDelivered: result.notificationDelivered ?? false,
    alreadyResponded: result.alreadyResponded ?? false,
  });
}