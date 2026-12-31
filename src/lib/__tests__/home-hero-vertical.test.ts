import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { homeHeroVerticalLabel } from "@/components/home/home-hero-vertical-selector";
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

describe("home hero vertical labels", () => {
  it("names all three established verticals", () => {
    assert.equal(homeHeroVerticalLabel("vehicle"), "Vehicles");
    assert.equal(homeHeroVerticalLabel("property"), "Properties");
    assert.equal(homeHeroVerticalLabel("electronics"), "Electronics");
  });
});

describe("hero navigation feature flags", () => {
  it("electronics live locally by default routes to marketplace visibility", () => {
    delete process.env.ENABLE_ELECTRONICS_MARKETPLACE;
    process.env.APP_ENV = "development";
    assert.equal(isLaunchFeatureVisible("electronics_marketplace"), true);
  });

  it("electronics hidden in production without explicit env", () => {
    delete process.env.ENABLE_ELECTRONICS_MARKETPLACE;
    process.env.APP_ENV = "production";
    assert.equal(isLaunchFeatureVisible("electronics_marketplace"), false);
  });

  it("vehicles remain on unless emergency off", () => {
    assert.equal(isLaunchFeatureVisible("vehicle_marketplace"), true);
  });
});