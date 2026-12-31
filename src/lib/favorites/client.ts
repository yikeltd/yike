export type FavoriteStateResponse = {
  saved: boolean;
};

export type FavoriteToggleResponse =
  | { ok: true; saved: boolean }
  | { ok: false; error: string };

export async function fetchFavoriteState(
  listingId: string
): Promise<FavoriteStateResponse> {
  const res = await fetch(
    `/api/favorites?listingId=${encodeURIComponent(listingId)}`,
    { credentials: "include" }
  );
  if (!res.ok) return { saved: false };
  return (await res.json()) as FavoriteStateResponse;
}

export async function mergeGuestFavoritesApi(
  listingIds: string[]
): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch("/api/favorites", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ listingIds }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    return { ok: false, error: body.error || "Could not merge saved listings." };
  }
  return { ok: true };
}

export async function toggleFavoriteApi(
  listingId: string
): Promise<FavoriteToggleResponse> {
  const res = await fetch("/api/favorites", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ listingId }),
  });
  const body = (await res.json().catch(() => ({}))) as FavoriteToggleResponse & {
    error?: string;
  };
  if (!res.ok) {
    return {
      ok: false,
      error: body.error || (res.status === 401 ? "Sign in to save listings." : "Could not update saved."),
    };
  }
  return body.ok === false
    ? body
    : { ok: true, saved: Boolean((body as { saved?: boolean }).saved) };
}