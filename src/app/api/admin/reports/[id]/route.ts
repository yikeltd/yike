import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin/api-auth";
import { requireAdminClientOr503 } from "@/lib/api/admin-client";
import { isNextResponse, jsonError } from "@/lib/api/http";
import { recordListingHistoryEvent } from "@/lib/listing-history/record";

const MODERATION_STATUSES = ["action_taken", "dismissed", "reviewed"] as const;

type ModStatus = (typeof MODERATION_STATUSES)[number];

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const admin = requireAdminClientOr503();
  if (isNextResponse(admin)) return admin;

  const { id } = await context.params;
  let body: { status?: string; note?: string } = {};
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid request", 400);
  }

  const status = body.status as ModStatus | undefined;
  if (!status || !MODERATION_STATUSES.includes(status)) {
    return jsonError("Invalid status", 400);
  }

  const { data: existing, error: fetchError } = await admin
    .from("listing_reports")
    .select("id, property_id, status, reason")
    .eq("id", id)
    .maybeSingle();

  if (fetchError || !existing) {
    return jsonError("Report not found", 404);
  }

  const { error: updateError } = await admin
    .from("listing_reports")
    .update({
      status,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (updateError) {
    return jsonError("Could not update report", 500);
  }

  void recordListingHistoryEvent(admin, {
    listingId: existing.property_id,
    eventType: "admin_reviewed",
    oldValue: { reportId: id, status: existing.status, reason: existing.reason },
    newValue: { reportId: id, status, moderation: true },
    actorId: auth.user.id,
    actorRole: auth.profile.role,
    source: "lex_reports_api",
    publicVisible: false,
    internalNote: body.note?.trim() || null,
  });

  if (status === "action_taken" || status === "dismissed") {
    void admin.rpc("yike_refresh_listing_report_thresholds", {
      p_property_id: existing.property_id,
    });
  }

  return NextResponse.json({ ok: true });
}