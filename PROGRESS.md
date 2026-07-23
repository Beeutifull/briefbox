# PROGRESS.md — dnevnik stanja (agent ažurira na kraju svake sesije)

## Trenutno stanje

- Faza: usvojen „vidljiv proizvod prvo" plan (spec+plan u docs/superpowers/). Inkrement 1
  „Studio temelj + skelet dashboarda" GOTOV na grani `feat/studio-foundation` (7 commit-ova,
  sve kapije zelene, whole-branch review: READY WITH NITS) — čeka pregled vlasnika + merge u main.
- Urađeno u ink. 1: shadcn/lucide app-shell; slugify + resolveUniqueSlug (unit-testirani);
  createOrgForUser/getOrgForUser (org+membership+free sub, ručno verifikovano na PG-u);
  onboarding (ime studija → org+slug) + gate; dashboard skelet (empty state + javni share link)
- Sledeće: ink. 2 (brief detalj/statusi/arhiva/seed) → 3 (javni intake /b/[slug]) →
  4 (AI strukturiranje, stub) → 5 (gating/paywall) → connect faza (pravi ključevi + deploy + Loom)
- Otvoreno: shadcn base=`radix/nova` (potvrditi branding); ruta `/b/[slug]` još ne postoji
  (link 404 do ink. 3); deferred minor tech-debt (TOCTOU slug, try/catch u onboarding action);
  Coolify/Hetzner PG string · Google OAuth · Resend · Vercel · Anthropic · Stripe · Upstash
  ostaju za connect fazu; KONTEKST.md obrisati pre javnog repoa
- Lokalni dev: Docker `briefbox-test-pg` (PG16, port 55432) pokrenut; .env.local podešen

## Istorija sesija

<!-- najnovije gore; format:
## [datum] Sesija N
- Urađeno: ...
- Sledeće: ...
- Otvoreno: ...
-->

## [2026-07-23] Sesija 3

- Urađeno: preusmerili strategiju na „vidljiv proizvod prvo" (spec + plan pod docs/superpowers/);
  subagent-driven izvršen inkrement 1 (6 taskova, TDD na čistoj logici, po review + fix po tasku,
  whole-branch review READY WITH NITS) na grani `feat/studio-foundation`
- Sledeće: pregled vlasnika + merge; pa inkrement 2 (brief detalj/statusi/arhiva/seed)
- Otvoreno: potvrditi shadcn branding (radix/nova); /b/[slug] ruta (ink. 3); deferred nits

## [2026-07-22] Sesija 2

- Urađeno: uvedeni ažurirani dokumenti vlasnika (SPEC/CLAUDE/IDEAS na srpskom, + KONTEKST, + PROGRESS);
  CLAUDE spojen sa drvetom foldera i @AGENTS.md importom; lib/email → lib/emails
- Sledeće: korak 3 — Better Auth jezgro
- Otvoreno: isto kao gore (ključevi/connection string)

## [2026-07-19] Sesija 1

- Urađeno: repo Beeutifull/briefbox (privatan); Next.js 16.2.10 scaffold; strogi TS/ESLint/Prettier/Vitest;
  CI (typecheck+lint+format+test) zelen; Drizzle šema (users, orgs, memberships, subscriptions + briefs)
  u lib/db vs features/briefs; migracija 0000_init generisana offline; driver prebačen na postgres-js
  (Coolify/Hetzner umesto Neon)
- Sledeće: korak 3 — Better Auth jezgro
- Otvoreno: svi eksterni ključevi; Next 16: middleware je sada proxy (src/proxy.ts)
