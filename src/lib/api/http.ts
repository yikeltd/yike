import { NextResponse } from "next/server";

export function jsonError(
  message: string,
  status: number,
  extra?: Record<string, unknown>
) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export function jsonUnavailable(message = "Service unavailable") {
  return jsonError(message, 503);
}

export function isNextResponse(value: unknown): value is NextResponse {
  return value instanceof NextResponse;
}