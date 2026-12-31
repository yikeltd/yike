import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { requireAdminApi } from "@/lib/admin/api-auth";
import { hasValidPinSession } from "@/lib/admin/pin";
import { writeAuditLog } from "@/lib/admin/audit";
import { tryCreateAdminClient } from "@/lib/supabase/admin";
import { recordListingHistoryEvent } from "@/lib/listing-history/record";
import { saveReviewDecision } from "@/lib/review-memory/memory";
import { applyReviewTrustImpact } from "@/lib/review-memory/trust-impact";
import type { ReviewDecisionType } from "@/lib/review-memory/constants";
import type { Property, PropertyStatus } from "@/types/database";
import { approveListingInPipeline, invalidateListingCaches } from "@/lib/listing-approval";

export const runtime = "nodejs";

type RouteCtx = { params: Promise<{ id: string }> };

const ACTIONS = [
  "approve",
  "reject",
  "flag",
  "hide",
  "request_edits",
  "rented",
  "pending",
] as const;

type ModerateAction = (typeof ACTIONS)[number];

const STATUS_MAP: Record<ModerateAction, PropertyStatus | null> = {
  approve: "approved",
  reject: "rejected",
  flag: "flagged",
  hide: "hidden",
  request_edits: "pending",
  rented: "rented",
  pending: "pending",
};

export async function POST(req: Request, ctx: RouteCtx) {
  const auth = await requireAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const pinValid = await hasValidPinSession(auth.user.id);
  if (!pinValid) {
    return NextResponse.json({ error: "Admin PIN required" }, { status: 403 });
  }

  const { id } = await ctx.params;
  const body = (await req.json()) as {
    action: ModerateAction;
    note?: string;
    clear_duplicate?: boolean;
    agent_verified?: boolean;
  };

  if (!ACTIONS.includes(body.action)) {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const admin = tryCreateAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }

  const { data: existing } = await admin
    .from("properties")
    .select(
      "id, title, status, possible_duplicate, moderation_note, agent_id, listing_type, property_type, moderation_flags, price_anomaly_level"
    )
    .eq("id", id)
    .single();

  if (!existing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }

  if (body.action === "approve") {
    const result = await approveListingInPipeline(admin, {
      listingId: id,
      adminId: auth.user.id,
      adminRole: auth.profile.role,
      agentVerified: body.agent_verified,
      note: body.note,
    });

    if (!result.ok) {
      const status = result.code ? 403 : 500;
      return NextResponse.json(
        { error: result.error, code: result.code },
        { status }
      );
    }

    return NextResponse.json({ listing: result.listing });
  }

  const now = new Date().toISOString();
  const nextStatus = STATUS_MAP[body.action];
  const patch: Record<string, unknown> = {
    status: nextStatus,
    moderation_note: body.note?.trim() || existing.moderation_note || null,
    updated_at: now,
  };

  if (body.action === "rented") {
    patch.listing_activity_status = "rented";
    patch.unavailable_at = now;
  }

  if (body.action === "pending" || body.action === "request_edits") {
    patch.review_hold_status = "update_requested";
  }

  if (body.clear_duplicate) {
    patch.possible_duplicate = false;
    patch.duplicate_confidence_score = null;
  }

  const { data, error } = await admin
    .from("properties")
    .update(patch)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  invalidateListingCaches({
    listingId: id,
    slug: data?.slug,
    assetType: data?.asset_type,
  });

  const auditAction =
    body.action === "flag"
      ? "listing.flag"
      : body.action === "hide"
        ? "listing.hide"
        : "listing.moderate";

  const hdrs = await headers();
  const ip = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim();

  await writeAuditLog({
    actor_id: auth.user.id,
    actor_role: auth.profile.role,
    action: auditAction,
    target_type: "property",
    target_id: id,
    metadata: {
      action: body.action,
      note: body.note ?? null,
      old_status: existing.status,
      new_status: nextStatus,
    },
    ip,
  });

  void recordListingHistoryEvent(admin, {
    listingId: id,
    eventType: "admin_reviewed",
    oldValue: { status: existing.status },
    newValue: { status: nextStatus, action: body.action },
    actorId: auth.user.id,
    actorRole: auth.profile.role,
    source: "admin_moderate",
    publicVisible: false,
    internalNote: body.note?.trim() || null,
  });

  const decisionMap: Partial<Record<ModerateAction, ReviewDecisionType>> = {
    approve: "approved",
    reject: "rejected",
    flag: "held_for_review",
    hide: "lowered_visibility",
    request_edits: "requested_update",
    pending: "requested_update",
    rented: "approved",
  };

  void saveReviewDecision(admin, {
    listing: existing as Property,
    decisionType: decisionMap[body.action] ?? "approved",
    decisionReason: body.note,
    adminId: auth.user.id,
    extraSignals: { moderate_action: body.action },
  });

  if (existing.agent_id) {
    void applyReviewTrustImpact(admin, {
      agentId: existing.agent_id,
      listingId: id,
      decisionType: decisionMap[body.action] ?? "approved",
      adminId: auth.user.id,
      reason: body.note,
    });
  }

  return NextResponse.json({ listing: data });
}
