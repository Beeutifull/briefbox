# SPEC.md — Briefbox (demo MVP)

## Svrha (NIJE proizvod za tržište)

Demo je marketinški dokaz za pozicioniranje „AI rescue / poslednjih 20%"
(vidi KONTEKST.md) — NIJE proizvod na prodaju i NIJE dokaz brzine radi brzine.

1. Before/after dokaz kvaliteta: „ovako izgleda AI-napravljena aplikacija
   dovedena u red" → hrani Loom i teardown sadržaj koji nosi GTM
2. Izvor boilerplate-a: generično se posle vadi u template repo
3. Javni primer kvaliteta: živ URL + repo kao portfolio

Rok: 5 radnih dana. Šta god radi uveče 5. dana = v1.

## Proizvod

AI alat za freelancere: klijenti šalju zahteve kroz javni formular, AI ih
strukturira u uredan brief, freelancer upravlja iz dashboarda.

### F1 — Javni intake formular

- Ruta `/b/[slug]` (slug = ime studija korisnika), BEZ auth-a
- Polja: ime, email, opis posla, rok, budžet (tekst/linkovi, bez upload-a)
- Zod validacija, Upstash rate limiting, honeypot
- Posle slanja: potvrda na ekranu + email obaveštenje vlasniku (Resend)

### F2 — AI strukturiranje briefa

- Claude API (Sonnet), server-side, structured output
- Izlaz: obim, deliverables, rok, budžet, otvorena pitanja, procena S/M/L
- UI: prikaz "sirovo vs. strukturirano" jedno pored drugog
- Timeout + fallback: pad AI poziva ne sme da obori aplikaciju
- Pro-only: AI predlog odgovora klijentu

### F3 — Dashboard + naplata

- Lista briefova: statusi novo / pregovori / prihvaćeno / odbijeno; detalj; arhiva
- Free plan: 5 briefova mesečno → paywall ekran
- Pro (Stripe subscription): neograničeno + AI predlog odgovora
- Stripe: Checkout, customer portal, webhooks (verifikacija potpisa + idempotencija)

### Tokovi koji moraju raditi besprekorno

1. Signup → izbor imena studija → javni link odmah spreman
2. Klijent: javni link → slanje → mejl vlasniku → brief u dashboardu sa AI strukturom
3. Upgrade: limit → paywall → Checkout (test mode) → webhook → Pro aktivan
4. Reset lozinke: pun ciklus preko mejla

## Stack (odlučeno, ne preispituje se)

Next.js App Router · TypeScript strict (nula `any`) · Postgres + Drizzle
(demo DB: self-hosted PG na Hetzner/Coolify uz PgBouncer; klijentski projekti: managed)
· Better Auth (email+lozinka, Google OAuth, reset, server-side sesije)
· Stripe · Anthropic API server-side · Resend + React Email (welcome, novi brief, reset)
· Sentry · Vitest (samo biznis logika: gating, webhook handleri)
· GitHub Actions CI (typecheck+lint+test) · Vercel (region fra1)
· Upstash rate limiting · Tailwind + shadcn/ui + Origin UI blokovi · lucide
· react-hook-form + Zod

## Van scope-a (ide u IDEAS.md, ne u kod)

Upload fajlova · timovi/multi-user UI · integracije · dark mode · i18n ·
bilo kakvo skeniranje/analiza koda · sve preko F1–F3

## Šema (minimalna)

users · orgs · memberships (org model u šemi, bez UI) · briefs · subscriptions

## Plan po danima

- Dan 1: repo init + CI, šema + migracije, Better Auth komplet, app shell, deploy (URL živ)
- Dan 2: briefs CRUD, javni intake, mejl obaveštenje, onboarding
- Dan 3: Stripe end-to-end + gating + testovi
- Dan 4: AI feature + Sentry + error/empty/loading stanja + mobilni prolaz
- Dan 5: seed, QA svih tokova, README, snimanje Looma

## Definicija gotovog

Svi tokovi rade na produkcionom URL-u · TS strict nula grešaka · CI zelen ·
rate limiting aktivan · nijedan ključ na klijentu · seed demo nalog ·
README za tuđeg CTO-a · Loom 2,5–3 min snimljen
