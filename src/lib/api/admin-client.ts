import type { SupabaseClient } from "@supabase/supabase-js";
import { tryCreateAdminClient, isAdminClientConfigured } from "@/lib/supabase/admin";
import { jsonUnavailable, isNextResponse } from "@/lib/api/http";
import { NextResponse } from "next/server";

/** Admin client or a 503 JSON response — never throws on missing env. */
export function requireAdminClientOr503():
  | SupabaseClient
  | NextResponse {
  if (!isAdminClientConfigured()) {
    return jsonUnavailable("Database is not configured");
  }
  const admin = tryCreateAdminClient();
  if (!admin) {
    return jsonUnavailable("Database is not configured");
  }
  return admin;
}

export function assertAdminClient(
  value: SupabaseClient | NextResponse
): asserts value is SupabaseClient {
  if (isNextResponse(value)) {
    throw new Error("admin_unavailable");
  }
}