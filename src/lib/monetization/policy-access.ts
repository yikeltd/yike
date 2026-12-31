import type { SupabaseClient } from "@supabase/supabase-js";
import type { MarketplaceMonetizationPolicyRow } from "@/lib/monetization/phase-service";

export class MarketplacePolicyUnavailableError extends Error {
  readonly code = "MARKETPLACE_POLICY_UNAVAILABLE" as const;

  constructor(message = "Marketplace monetisation policy is unavailable.") {
    super(message);
    this.name = "MarketplacePolicyUnavailableError";
  }
}

const POLICY_TABLE = "marketplace_monetization_policy";

/** Production paths must not assume growth phase when policy cannot be read. */
export async function requireMarketplaceMonetizationPolicy(
  admin: SupabaseClient
): Promise<MarketplaceMonetizationPolicyRow> {
  const { data, error } = await admin
    .from(POLICY_TABLE)
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    throw new MarketplacePolicyUnavailableError(error.message);
  }
  if (!data) {
    throw new MarketplacePolicyUnavailableError(
      "marketplace_monetization_policy row missing (migration not applied)."
    );
  }

  return data as MarketplaceMonetizationPolicyRow;
}