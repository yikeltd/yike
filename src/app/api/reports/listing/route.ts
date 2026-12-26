import { NextResponse } from "next/server";
import { getAdminAlertInbox } from "@/lib/email/admin-inbox";
import { sendAdminAlert, sendReportReceivedEmail } from "@/lib/email/service";
import { getSession } from "@/lib/auth";
import { recordListingHistoryEvent } from "@/lib/listing-history/record";
import { recordTrustScoreEvent } from "@/lib/trust/score-engine/events";
import { requireAdminClientOr503 } from "@/lib/api/admin-client";
import { isNextResponse, jsonError } from "@/lib/api/http";
import { clientIpFromRequest } from "@/lib/reports/ip-rate-limit";
import { isActionRateLimited } from "@/lib/api/rate-limit";
import { submitListingReport } from "@/lib/reports/submit-listing-report";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const admin = requireAdminClientOr503();
    if (isNextResponse(admin)) return admin;

    const ip = clientIpFromRequest(request);
    if (
      await isActionRateLimited(admin, `report-ip:${ip}`, "listing_report", {
        max: 12,
        windowMs: 60 * 60 * 1000,
      })
    ) {
      return jsonError("Too many reports. Try again later.", 429);
    }

    let body: {
      propertyId?: string;
      reason?: string;
      message?: string;
      reporterName?: string;
      reporterPhone?: string;
      reporterEmail?: string;
    } = {};

    try {
      body = await request.json();
    } catch {
      return jsonError("Invalid request", 400);
    }

    const session = await getSession();

    const result = await submitListingReport(admin, {
      propertyId: String(body.propertyId ?? "").trim(),
      reason: String(body.reason ?? "").trim(),
      message: body.message,
      reporterName: body.reporterName,
      reporterPhone: body.reporterPhone,
      reporterUserId: session?.id ?? null,
    });

    if (!result.ok) {
      if (result.code === "not_found") return jsonError(result.message, 404);
      if (result.code === "duplicate") return jsonError(result.message, 409);
      return jsonError(result.message, 400);
    }

    const propertyId = String(body.propertyId ?? "").trim();

    const { data: property } = await admin
      .from("properties")
      .select("id, title, agent_id")
      .eq("id", propertyId)
      .maybeSingle();

    void admin.rpc("yike_refresh_listing_report_thresholds", {
      p_property_id: propertyId,
    });

    void recordListingHistoryEvent(admin, {
      listingId: propertyId,
      eventType: "report_received",
      newValue: { reason: body.reason, reportId: result.reportId },
      actorId: session?.id ?? null,
      actorRole: session ? "user" : "guest",
      source: "reports_api",
      publicVisible: false,
      internalNote: body.message?.trim() || null,
    });

    void recordTrustScoreEvent(admin, {
      entityType: "listing",
      entityId: propertyId,
      eventType: "complaint_received",
      reason: `Listing reported: ${body.reason}`,
      metadata: { reportId: result.reportId, reason: body.reason },
    });
    if (property?.agent_id) {
      void recordTrustScoreEvent(admin, {
        entityType: "agent",
        entityId: property.agent_id,
        eventType: "complaint_received",
        reason: `Complaint on listing: ${body.reason}`,
        metadata: { propertyId, reportId: result.reportId },
      });
    }

    const email = body.reporterEmail?.trim();
    if (email && property) {
      void sendReportReceivedEmail(admin, {
        email,
        reporterName: body.reporterName?.trim() || "Yike user",
        listingTitle: property.title,
        reportId: result.reportId,
      });
    } else if (property) {
      void sendAdminAlert(admin, {
        to: getAdminAlertInbox(),
        subject: "Listing reported — review needed",
        body: `${body.reporterName?.trim() || "Someone"} reported "${property.title}" (${body.reason}).\n\nReview: /lex/auth/reports`,
      });
    }

    return NextResponse.json({ ok: true, reportId: result.reportId });
  } catch (err) {
    console.error("[reports/listing]", err);
    return jsonError("Service unavailable", 503);
  }
}