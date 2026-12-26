#!/usr/bin/env node
/**
 * Baseline Lighthouse (performance + a11y) for key public routes.
 * Requires: npx lighthouse (devDependency) and a running app.
 *
 * Example:
 *   BASE_URL=http://127.0.0.1:3000 node scripts/lighthouse-baseline.mjs
 */
import { execSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const base = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const routes = ["/", "/search", "/vehicles"];
const outDir = "docs/performance/lighthouse-baseline";

mkdirSync(outDir, { recursive: true });

for (const route of routes) {
  const url = `${base}${route}`;
  const slug = route === "/" ? "home" : route.replace(/\//g, "").slice(0, 24);
  const out = `${outDir}/${slug}.json`;
  console.log(`Lighthouse → ${url}`);
  try {
    execSync(
      `npx --yes lighthouse "${url}" --only-categories=performance,accessibility --output=json --output-path=${out} --chrome-flags="--headless" --quiet`,
      { stdio: "inherit" }
    );
  } catch (e) {
    console.warn(`Skipped ${url}:`, e.message);
  }
}

console.log(`Reports written under ${outDir}/`);