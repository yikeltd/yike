import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { isLaunchFeatureVisible } from "@/lib/launch-mode";

const ORIGINAL = {
  ENABLE_ELECTRONICS_MARKETPLACE: process.env.ENABLE_ELECTRONICS_MARKETPLACE,
  APP_ENV: process.env.APP_ENV,
};

afterEach(() => {
  for (const [key, value] of Object.entries(ORIGINAL)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe("electronics_marketplace launch visibility", () => {
  it("is visible in local/non-production when env unset", () => {
    delete process.env.ENABLE_ELECTRONICS_MARKETPLACE;
    process.env.APP_ENV = "development";
    assert.equal(isLaunchFeatureVisible("electronics_marketplace"), true);
  });

  it("is hidden in production when env unset", () => {
    delete process.env.ENABLE_ELECTRONICS_MARKETPLACE;
    process.env.APP_ENV = "production";
    assert.equal(isLaunchFeatureVisible("electronics_marketplace"), false);
  });

  it("honours explicit ENABLE_ELECTRONICS_MARKETPLACE=true in production", () => {
    process.env.ENABLE_ELECTRONICS_MARKETPLACE = "true";
    process.env.APP_ENV = "production";
    assert.equal(isLaunchFeatureVisible("electronics_marketplace"), true);
  });

  it("honours explicit ENABLE_ELECTRONICS_MARKETPLACE=false locally", () => {
    process.env.ENABLE_ELECTRONICS_MARKETPLACE = "false";
    process.env.APP_ENV = "development";
    assert.equal(isLaunchFeatureVisible("electronics_marketplace"), false);
  });
});