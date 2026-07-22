# PROGRESS.md — dnevnik stanja (agent ažurira na kraju svake sesije)

## Trenutno stanje

- Faza: Dan 1 u toku — koraci 0–3 gotovi (repo + CI, scaffold, šema, Better Auth jezgro
  verifikovano protiv lokalnog PG-a: signup/login/session/sign-out/proxy guard)
- Sledeće: korak 4 (Google OAuth + password reset preko Resend), korak 5 (app shell + shadcn),
  korak 6 (Vercel deploy, fra1)
- Otvoreno: Coolify/Hetzner PG connection string (uz PgBouncer) · Google OAuth ključevi ·
  Resend API ključ · Vercel nalog povezan sa repoom · KONTEKST.md obrisati pre javnog repoa
- Lokalni dev: Docker kontejner `briefbox-test-pg` (PG16, port 55432) dok ne stigne Coolify;
  .env.local već podešen na njega

## Istorija sesija

<!-- najnovije gore; format:
## [datum] Sesija N
- Urađeno: ...
- Sledeće: ...
- Otvoreno: ...
-->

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
