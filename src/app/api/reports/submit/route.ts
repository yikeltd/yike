import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { jsonError } from "@/lib/api/http";
import { submitUserReport } from "@/lib/trust-safety/service";
import { ReportCategory } from "@/types/trust-safety";

export async function POST(request: Request) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    if (!isSupabaseConfigured()) {
      return jsonError("Service unavailable", 503);
    }
    const supabase = await createClient();
    if (!supabase) {
      return jsonError("Service unavailable", 503);
    }
    const body = await request.json();

    const {
      reportedUserId,
      reportedListingId,
      reportedConversationId,
      category,
      description,
      evidence,
    } = body;

    if (!reportedUserId || !category || !description) {
      return NextResponse.json(
        { error: "Missing required report parameters (reportedUserId, category, description)" },
        { status: 400 }
      );
    }

    const report = await submitUserReport(supabase, {
      reporterId: user.id,
      reportedUserId,
      reportedListingId,
      reportedConversationId,
      category: category as ReportCategory,
      description: String(description).slice(0, 2000),
      evidence: Array.isArray(evidence) ? evidence : [],
    });

    if (!report?.id) {
      return jsonError("Could not save report", 500);
    }

    return NextResponse.json({
      success: true,
      message: "Report received. Our Trust & Safety team will review the evidence.",
      reportId: report.id,
    });
  } catch (err: unknown) {
    console.error("[reports/submit]", err);
    const msg = err instanceof Error ? err.message : "Failed to submit report";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
