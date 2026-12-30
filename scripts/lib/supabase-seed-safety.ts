/** Shared Supabase seed safety guards (sandbox / local only). */

export const PRODUCTION_SUPABASE_REF = "hlpojfurfldvcxfxhveg";

export function projectRefFromUrl(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const host = new URL(url).hostname;
    const m = host.match(/^([a-z0-9]+)\.supabase\.co$/i);
    return m?.[1]?.toLowerCase() ?? null;
  } catch {
    return null;
  }
}

export function resolveSupabaseSeedTarget() {
  const url =
    process.env.SUPABASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
  const ref = projectRefFromUrl(url);
  return { url, key, ref };
}

export function assertSafeSeedTarget(
  ref: string | null,
  opts: { dryRun: boolean; allowProductionRef?: boolean },
) {
  const allowProd =
    opts.allowProductionRef || process.env.ALLOW_PRODUCTION_SEED === "1";

  if (!ref) {
    if (opts.dryRun) {
      console.warn(
        "No Supabase URL configured — dry-run will print the plan only (no target validation).",
      );
      return;
    }
    throw new Error(
      "Could not parse Supabase project ref from SUPABASE_URL / NEXT_PUBLIC_SUPABASE_URL.",
    );
  }

  if (ref === PRODUCTION_SUPABASE_REF && opts.dryRun && !allowProd) {
    console.warn(
      "WARNING: target is production. Dry-run only — writes refused without ALLOW_PRODUCTION_SEED=1.",
    );
    return;
  }

  if (ref === PRODUCTION_SUPABASE_REF && !allowProd) {
    throw new Error(
      `REFUSED: target is production (\`${PRODUCTION_SUPABASE_REF}\`). ` +
        "Use sandbox `gyxemepnrkwxocgzfbeo` or local Supabase with service role in .env.local. " +
        "Never seed production without founder override.",
    );
  }

  if (ref === PRODUCTION_SUPABASE_REF && allowProd) {
    console.warn("WARNING: ALLOW_PRODUCTION_SEED=1 — writing sample rows to PRODUCTION.");
  }
}