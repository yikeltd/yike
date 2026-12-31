# Yike.ng — Agent Guide

Read `.cursor/rules/yike-product-direction.mdc` before any change. Direction is **locked** unless the founder overrides it.

**Platform Constitution (architecture frozen):** `.cursor/rules/platform-constitution.mdc` · `docs/architecture/PLATFORM_CONSTITUTION.md` — no new infrastructure layers; ship capabilities only.  
**Enterprise Activation (pre-launch):** `.cursor/rules/enterprise-activation.mdc` · `docs/launch/ENTERPRISE_ACTIVATION_PROGRAM.md` · lifecycle `docs/architecture/CAPABILITY_LIFECYCLE.md`  
**Product OS:** Intelligent Marketplace — `.cursor/rules/intelligent-marketplace.mdc` · `docs/product/INTELLIGENT_MARKETPLACE.md`  
**Design governance (YDS):** `.cursor/rules/yike-design-system.mdc` · `docs/design/YIKE_DESIGN_SYSTEM.md`

## Quick reference

- **Stack:** Next.js App Router, TypeScript, Tailwind, Supabase, Coolify (Hetzner)
- **Colors:** Navy `#031B4E` · Gold `#E4B547` (tokens in `src/app/globals.css`)
- **Logo:** `public/images/logo.webp`
- **Media:** `src/lib/media/` — all uploads must use the optimization pipeline
- **MVP:** listings, search, trust, moderation — no payments/chat/AI
- **UX doctrine:** system thinks first; progressive disclosure; one fact once; never invent metrics

## Commands

```bash
npm run dev    # always run while building — preview at http://localhost:3000
npm run build  # production check before deploy
node scripts/optimize-brand-assets.mjs   # regenerate favicons from logo.png
```

**Local preview:** Start `npm run dev` at the beginning of UI work and open the affected routes locally before pushing to Coolify.

## Deploy

- **GitHub:** `yikeltd/yike` · **Production:** `yike.ng` · **Coolify:** `control.stankings.com`
- Push to `main` → Coolify production deploy via GitHub App webhook
- Env vars: see `.env.example` (set in Coolify application environment)
- Docs: `docs/engineering/DEPLOYMENT_STANDARD.md`, `docs/engineering/PLATFORM_STANDARD.md`
- **Agent rule:** When work is done, commit all related changes and push to `origin/main` — do not leave the tree dirty or unpushed unless the founder says to hold. See `.cursor/rules/ship-everything.mdc`.

## Supabase

- **Production project:** `hlpojfurfldvcxfxhveg` · `https://hlpojfurfldvcxfxhveg.supabase.co`
- **Migrations:** `supabase/migrations/` — apply **only new** files (SQL Editor on production, or `npm run db:push` locally). Do not re-run migrations already on production.
- **Check status:** `npm run db:status` (requires linked CLI)
- Admin console (private): `/lex` — staff login · `/lex/auth` command center · `/lex/support` · `/lex/tech`. Seed admin: `SUPABASE_SERVICE_ROLE_KEY=... npm run admin:ensure`

## Architecture baseline

- Audit approved 2026-07-22 — Yike is the **Stankings Marketplace Platform**
- Docs: `docs/architecture/ECOSYSTEM_ALIGNMENT.md`, `PASSPORT_INTEGRATION_READINESS.md`, `docs/launch/`
- Launch gates: `src/lib/launch-mode/` — Vehicles pending until Passport prep complete
- Do **not** rebuild Passport, Trust Engine, or Payments (BayRight) inside Yike

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
