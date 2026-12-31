import { request as playwrightRequest } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { e2eBuyerLoginReady } from "./helpers/staging-env";

async function globalSetup() {
  const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3001";
  const status = e2eBuyerLoginReady();

  mkdirSync("e2e/.auth", { recursive: true });

  if (!status.ready) {
    console.log("[e2e setup] skipped auth storage —", status.reasons.join("; "));
    return;
  }

  const email = process.env.YIKE_E2E_BUYER_EMAIL!;
  const password = process.env.YIKE_E2E_BUYER_PASSWORD!;

  const request = await playwrightRequest.newContext({ baseURL });
  const login = await request.post("/api/auth/login", {
    data: { identifier: email, password },
  });

  if (!login.ok()) {
    console.warn("[e2e setup] login failed", login.status(), await login.text());
    await request.dispose();
    return;
  }

  await request.storageState({ path: "e2e/.auth/buyer.json" });
  await request.dispose();
  console.log("[e2e setup] saved buyer storage state");
}

export default globalSetup;