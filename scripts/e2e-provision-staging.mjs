#!/usr/bin/env node
/**
 * Provision synthetic E2E users on a NON-PRODUCTION Supabase project.
 *
 * Required:
 *   SUPABASE_URL or NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *   YIKE_E2E_STAGING_PROJECT_REF (must NOT be hlpojfurfldvcxfxhveg)
 *
 * Optional passwords (defaults shown):
 *   YIKE_E2E_BUYER_PASSWORD, YIKE_E2E_SELLER_PASSWORD, YIKE_E2E_MOD_PASSWORD
 */
import { createClient } from "@supabase/supabase-js";

const PROD = "hlpojfurfldvcxfxhveg";
const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ref = process.env.YIKE_E2E_STAGING_PROJECT_REF ?? "";

if (!url || !key) {
  console.error("Missing Supabase URL or service role key");
  process.exit(1);
}
if (url.includes(PROD) || ref === PROD) {
  console.error("Refusing to provision on production project", PROD);
  process.exit(1);
}

const admin = createClient(url, key, { auth: { persistSession: false } });

const users = [
  {
    email: process.env.YIKE_E2E_BUYER_EMAIL ?? "yike-e2e-buyer@staging.test",
    password: process.env.YIKE_E2E_BUYER_PASSWORD ?? "YikeE2EBuyer!2026",
    role: "user",
  },
  {
    email: process.env.YIKE_E2E_SELLER_EMAIL ?? "yike-e2e-seller@staging.test",
    password: process.env.YIKE_E2E_SELLER_PASSWORD ?? "YikeE2ESeller!2026",
    role: "agent",
  },
  {
    email: process.env.YIKE_E2E_MOD_EMAIL ?? "yike-e2e-mod@staging.test",
    password: process.env.YIKE_E2E_MOD_PASSWORD ?? "YikeE2EMod!2026",
    role: "admin",
  },
];

for (const u of users) {
  const { data, error } = await admin.auth.admin.createUser({
    email: u.email,
    password: u.password,
    email_confirm: true,
    user_metadata: { full_name: u.email.split("@")[0], role: u.role },
  });
  if (error && !/already|exists|registered/i.test(error.message)) {
    console.error(u.email, error.message);
    continue;
  }
  const userId = data?.user?.id;
  if (userId) {
    await admin.from("profiles").update({ role: u.role }).eq("id", userId);
  }
  console.log("ok", u.email, userId ?? "(existing)");
}

console.log("\nSet in .env.e2e.local:");
console.log("YIKE_E2E_BUYER_EMAIL=", users[0].email);
console.log("YIKE_E2E_BUYER_PASSWORD=(your password)");
console.log("YIKE_E2E_SELLER_EMAIL=", users[1].email);
console.log("YIKE_E2E_MOD_EMAIL=", users[2].email);