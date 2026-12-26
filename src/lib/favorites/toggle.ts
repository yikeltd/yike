import type { SupabaseClient } from "@supabase/supabase-js";

export async function userHasFavorite(
  supabase: SupabaseClient,
  userId: string,
  listingId: string
): Promise<boolean> {
  const { data } = await supabase
    .from("favorites")
    .select("id")
    .eq("user_id", userId)
    .eq("property_id", listingId)
    .maybeSingle();
  return Boolean(data);
}

export async function listingIsSavable(
  supabase: SupabaseClient,
  listingId: string
): Promise<boolean> {
  const { data } = await supabase
    .from("properties")
    .select("id, status, expires_at, availability_status, moderation_state")
    .eq("id", listingId)
    .maybeSingle();
  if (!data) return false;
  if (data.status !== "approved") return false;
  if (data.expires_at && new Date(data.expires_at as string) <= new Date()) return false;
  const avail = (data.availability_status as string | null) ?? "available";
  if (avail === "hidden") return false;
  const mod = data.moderation_state as string | null;
  if (mod === "under_investigation" || mod === "rejected") return false;
  return true;
}

export async function toggleUserFavorite(
  supabase: SupabaseClient,
  userId: string,
  listingId: string
): Promise<{ ok: true; saved: boolean } | { ok: false; error: string }> {
  const savable = await listingIsSavable(supabase, listingId);
  if (!savable) {
    const exists = await userHasFavorite(supabase, userId, listingId);
    if (exists) {
      const { error } = await supabase
        .from("favorites")
        .delete()
        .eq("user_id", userId)
        .eq("property_id", listingId);
      if (error) return { ok: false, error: "Could not remove from saved." };
      return { ok: true, saved: false };
    }
    return { ok: false, error: "Listing is not available to save." };
  }

  const exists = await userHasFavorite(supabase, userId, listingId);
  if (exists) {
    const { error } = await supabase
      .from("favorites")
      .delete()
      .eq("user_id", userId)
      .eq("property_id", listingId);
    if (error) return { ok: false, error: "Could not remove from saved." };
    return { ok: true, saved: false };
  }

  const { error } = await supabase.from("favorites").insert({
    user_id: userId,
    property_id: listingId,
  });
  if (error) {
    if (error.code === "23505") return { ok: true, saved: true };
    return { ok: false, error: "Could not save listing." };
  }
  return { ok: true, saved: true };
}

export async function listUserFavoriteIds(
  supabase: SupabaseClient,
  userId: string
): Promise<string[]> {
  const { data, error } = await supabase
    .from("favorites")
    .select("property_id")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) return [];
  return (data ?? []).map((row) => row.property_id as string);
}