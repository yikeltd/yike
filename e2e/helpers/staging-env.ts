export type E2EEnvStatus = {
  ready: boolean;
  reasons: string[];
};

const PRODUCTION_REF = "hlpojfurfldvcxfxhveg";

function supabaseGuardReasons(): string[] {
  const reasons: string[] = [];
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? "";
  if (!url) reasons.push("Missing NEXT_PUBLIC_SUPABASE_URL");
  else if (url.includes(PRODUCTION_REF)) {
    reasons.push("Refusing production Supabase URL for authenticated E2E");
  }
  return reasons;
}

export function e2eBuyerLoginReady(): E2EEnvStatus {
  const reasons = [...supabaseGuardReasons()];
  if (!process.env.YIKE_E2E_BUYER_EMAIL?.trim() || !process.env.YIKE_E2E_BUYER_PASSWORD?.trim()) {
    reasons.push("Set YIKE_E2E_BUYER_EMAIL and YIKE_E2E_BUYER_PASSWORD");
  }
  return { ready: reasons.length === 0, reasons };
}

export function e2eEnvStatus(): E2EEnvStatus {
  const reasons = [...e2eBuyerLoginReady().reasons];

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()) {
    reasons.push("Missing SUPABASE_SERVICE_ROLE_KEY (reports/leads on app server)");
  }

  if (!process.env.YIKE_E2E_LISTING_ID?.trim()) {
    reasons.push("Set YIKE_E2E_LISTING_ID (approved listing UUID)");
  }

  if (!process.env.YIKE_E2E_AGENT_ID?.trim()) {
    reasons.push("Set YIKE_E2E_AGENT_ID (matches listing agent_id)");
  }

  return { ready: reasons.length === 0, reasons };
}

export function e2eSkipReason(): string {
  return e2eEnvStatus().reasons.join("; ");
}

export function e2eSellerReady(): E2EEnvStatus {
  const reasons = [...e2eBuyerLoginReady().reasons];
  if (!process.env.YIKE_E2E_SELLER_EMAIL?.trim() || !process.env.YIKE_E2E_SELLER_PASSWORD?.trim()) {
    reasons.push("Set YIKE_E2E_SELLER_EMAIL and YIKE_E2E_SELLER_PASSWORD");
  }
  return { ready: reasons.length === 0, reasons };
}

export function e2eModeratorReady(): E2EEnvStatus {
  const reasons = [...supabaseGuardReasons()];
  if (!process.env.YIKE_E2E_MOD_EMAIL?.trim() || !process.env.YIKE_E2E_MOD_PASSWORD?.trim()) {
    reasons.push("Set YIKE_E2E_MOD_EMAIL and YIKE_E2E_MOD_PASSWORD");
  }
  return { ready: reasons.length === 0, reasons };
}