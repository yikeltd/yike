import type { SupabaseClient } from "@supabase/supabase-js";
import { REPORT_REASONS, OPEN_REPORT_STATUSES } from "@/lib/constants";

export type SubmitListingReportInput = {
  propertyId: string;
  reason: string;
  message?: string | null;
  reporterName?: string | null;
  reporterPhone?: string | null;
  reporterUserId?: string | null;
};

export type SubmitListingReportResult =
  | { ok: true; reportId: string; duplicate: boolean }
  | { ok: false; code: "not_found" | "invalid" | "duplicate"; message: string };

export function validateListingReportInput(input: SubmitListingReportInput): string | null {
  if (!input.propertyId.trim() || !input.reason.trim()) {
    return "propertyId and reason required";
  }
  if (!REPORT_REASONS.includes(input.reason as (typeof REPORT_REASONS)[number])) {
    return "Invalid reason";
  }
  return null;
}

export async function findDuplicateOpenReport(
  admin: SupabaseClient,
  input: SubmitListingReportInput
): Promise<string | null> {
  let query = admin
    .from("listing_reports")
    .select("id")
    .eq("property_id", input.propertyId)
    .in("status", [...OPEN_REPORT_STATUSES])
    .limit(1);

  if (input.reporterUserId) {
    query = query.eq("reporter_user_id", input.reporterUserId);
  } else if (input.reporterPhone?.trim()) {
    query = query.eq("reporter_phone", input.reporterPhone.trim());
  } else {
    return null;
  }

  const { data } = await query.maybeSingle();
  return data?.id ?? null;
}

export async function submitListingReport(
  admin: SupabaseClient,
  input: SubmitListingReportInput
): Promise<SubmitListingReportResult> {
  const validationError = validateListingReportInput(input);
  if (validationError) {
    return { ok: false, code: "invalid", message: validationError };
  }

  const duplicateId = await findDuplicateOpenReport(admin, input);
  if (duplicateId) {
    return {
      ok: false,
      code: "duplicate",
      message: "You already have an open report for this listing.",
    };
  }

  const { data: property } = await admin
    .from("properties")
    .select("id, title, agent_id")
    .eq("id", input.propertyId)
    .maybeSingle();

  if (!property) {
    return { ok: false, code: "not_found", message: "Listing not found" };
  }

  const { data: report, error } = await admin
    .from("listing_reports")
    .insert({
      property_id: input.propertyId,
      reporter_user_id: input.reporterUserId ?? null,
      reporter_name: input.reporterName?.trim() || null,
      reporter_phone: input.reporterPhone?.trim() || null,
      reason: input.reason,
      message: input.message?.trim() || null,
      status: "open",
    })
    .select("id")
    .single();

  if (error || !report) {
    return { ok: false, code: "invalid", message: "Could not save report" };
  }

  return { ok: true, reportId: report.id, duplicate: false };
}