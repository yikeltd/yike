"use client";

import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import {
  isGuestFavorite,
  toggleGuestFavorite,
} from "@/lib/guest-favorites";
import { fetchFavoriteState, toggleFavoriteApi } from "@/lib/favorites/client";
import { useAuth } from "@/components/auth/auth-provider";
import { cn } from "@/lib/utils";

export function ListingSaveButton({
  listingId,
  className,
  compact = false,
}: {
  listingId: string;
  className?: string;
  /** Icon-only for dense browse cards. */
  compact?: boolean;
}) {
  const { user, setListingSaved } = useAuth();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!user) {
        setSaved(isGuestFavorite(listingId));
        return;
      }
      const state = await fetchFavoriteState(listingId);
      if (!cancelled) setSaved(state.saved);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [listingId, user]);

  async function toggle() {
    if (busy) return;
    setBusy(true);
    setError(null);
    if (!user) {
      setSaved(toggleGuestFavorite(listingId));
      setBusy(false);
      return;
    }
    const result = await toggleFavoriteApi(listingId);
    if (!result.ok) {
      setError(result.error);
      setBusy(false);
      return;
    }
    setSaved(result.saved);
    setListingSaved(listingId, result.saved);
    setBusy(false);
  }

  const label = error ?? (saved ? "Saved" : "Save");

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          void toggle();
        }}
        disabled={busy}
        aria-label={error ? error : saved ? "Remove from saved" : "Save listing"}
        className={cn(
          compact
            ? "pressable inline-flex h-7 w-7 items-center justify-center rounded-full text-navy hover:bg-navy/5"
            : "inline-flex items-center gap-1.5 rounded-full border border-navy/12 bg-white px-3 py-1.5 text-xs font-bold text-navy",
          error && !compact && "border-red-200 text-red-700",
          className,
        )}
      >
        <Heart
          className={cn(
            compact ? "h-3.5 w-3.5" : "h-4 w-4",
            saved && !error && "animate-heart-pop",
            saved && !error
              ? compact
                ? "fill-red-500 text-red-500"
                : "fill-gold text-gold"
              : "text-navy/50",
            error && "text-red-500"
          )}
        />
        {compact ? null : label}
      </button>
      {error && compact ? (
        <span className="sr-only" role="status">
          {error}
        </span>
      ) : null}
    </>
  );
}