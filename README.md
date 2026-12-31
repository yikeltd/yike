# Yike.ng

The fastest and safest way to find real houses in Nigeria.

Nigeria marketplace platform — **Property**, **Vehicles**, and **Electronics** verticals on one shared stack (accounts, trust, enquiries, Lex moderation). Mobile-first browse, seller listings, and staff console at `/lex`.

## Brand (locked)

| Token | Hex | Use |
|-------|-----|-----|
| Navy | `#031B4E` | Nav, dark foundation, trust |
| Gold | `#E4B547` | CTAs, badges, verified, highlights |

Logo: `public/images/logo.webp` (transparent). Regenerate assets: `npm run optimize:brand`

Product direction is locked in `.cursor/rules/yike-product-direction.mdc` — do not deviate unless the founder says so.

## Stack

- **Next.js** (App Router) + TypeScript + Tailwind CSS
- **Supabase** — Auth, Postgres, Storage
- **Coolify (Hetzner)** — production deployment via Docker
- **PWA-ready** — `manifest.json` + mobile viewport

## Marketplace verticals

| Vertical | Public browse | Create listing |
|----------|---------------|----------------|
| Property | `/search`, `/buy`, `/rent`, … | `/agent/listings/property` |
| Vehicles | `/vehicles` | `/agent/listings/vehicle` |
| Electronics | `/electronics` (local on by default; production needs `ENABLE_ELECTRONICS_MARKETPLACE=true`) | `/agent/listings/electronics` |

Shared: favourites, saved searches, written enquiries, reporting, seller dashboard, monetisation policy (see `docs/audits/MONETISATION_MARKETPLACE_UX.md`).

**Developer handover:** `docs/DEVELOPER_HANDOVER.md`

## Quick start

### 1. Install

```bash
npm install
```

### 2. Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Run the migration in `supabase/migrations/20250604000000_initial_schema.sql` via SQL Editor or CLI:

```bash
npx supabase link --project-ref YOUR_REF
npx supabase db push
```

3. Create Storage bucket `property-media` (public read). All agent uploads go through `POST /api/media/upload` — auto WebP + thumb/medium/large sizes.
4. Copy `.env.example` → `.env.local` and add your URL + anon key.

### 3. First admin user

After signing up, promote your profile in SQL:

```sql
UPDATE profiles SET role = 'admin' WHERE id = 'YOUR_USER_UUID';
```

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploy to Coolify

**GitHub:** [yikeltd/yike](https://github.com/yikeltd/yike) · **Production:** [yike.ng](https://yike.ng) · **Deploy:** Coolify ([docs/engineering/DEPLOYMENT_STANDARD.md](docs/engineering/DEPLOYMENT_STANDARD.md))

Push to `main` → Coolify builds and deploys automatically via GitHub App webhook.

### Environment variables (Coolify → yike application)

| Key | Scope |
|-----|--------|
| `NEXT_PUBLIC_SUPABASE_URL` | Production |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Production |
| `SUPABASE_SERVICE_ROLE_KEY` | Production (secret) |
| `SENDCHAMP_API_KEY` | Production (secret) |
| `RESEND_API_KEY` | Production (secret) |
| `CRON_SECRET` | Production (secret) |

See `.env.example` for all keys. Supabase: [API settings](https://supabase.com/dashboard/project/hlpojfurfldvcxfxhveg/settings/api).

## Routes

| Public | Agent | Admin |
|--------|-------|-------|
| `/` | `/agent` | `/lex/auth` |
| `/search` | `/agent/listings` | `/lex/auth/listings` |
| `/properties/[id]` | `/agent/listings/new` | `/lex/auth/agents` |
| `/agents/[id]` | `/agent/verification` | `/lex/auth/reports` |
| `/saved` | | `/lex/auth/featured` |
| `/post-property` | | |
| `/verify-agent` | | |

## Brand

- Domain: [yike.ng](https://yike.ng)
- Social: [@real_yike](https://x.com/real_yike) · [facebook.com/realyike](https://facebook.com/realyike)

## License

Private — Yike.ng

<!-- coolify-webhook-verify 2026-07-20 -->
