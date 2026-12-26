import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  listUserFavoriteIds,
  listingIsSavable,
  toggleUserFavorite,
  userHasFavorite,
} from "@/lib/favorites/toggle";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const listingId = searchParams.get("listingId")?.trim();

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json(
      listingId ? { saved: false } : { ids: [] as string[] }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      listingId ? { saved: false } : { ids: [] as string[] }
    );
  }

  if (listingId) {
    const saved = await userHasFavorite(supabase, user.id, listingId);
    return NextResponse.json({ saved });
  }

  const ids = await listUserFavoriteIds(supabase, user.id);
  return NextResponse.json({ ids });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Unavailable" }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in to save listings." }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const listingIds = body.listingIds;
  if (Array.isArray(listingIds)) {
    const unique = [
      ...new Set(
        listingIds
          .map((id) => String(id ?? "").trim())
          .filter((id) => id.length > 0)
      ),
    ];
    const { listingIsSavable } = await import("@/lib/favorites/toggle");
    for (const propertyId of unique) {
      const savable = await listingIsSavable(supabase, propertyId);
      if (!savable) continue;
      const { error } = await supabase.from("favorites").upsert(
        { user_id: user.id, property_id: propertyId },
        { onConflict: "user_id,property_id", ignoreDuplicates: true }
      );
      if (error) {
        return NextResponse.json({ error: "Could not merge saved listings." }, { status: 500 });
      }
    }
    return NextResponse.json({ ok: true, merged: unique.length });
  }

  const listingId = String(body.listingId ?? "").trim();
  if (!listingId) {
    return NextResponse.json({ error: "Missing listing." }, { status: 400 });
  }

  const savable = await listingIsSavable(supabase, listingId);
  if (!savable) {
    const exists = await userHasFavorite(supabase, user.id, listingId);
    if (!exists) {
      return NextResponse.json({ error: "Listing is not available to save." }, { status: 404 });
    }
  }

  const result = await toggleUserFavorite(supabase, user.id, listingId);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }

  return NextResponse.json({ ok: true, saved: result.saved });
}