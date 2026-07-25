# PROGRESS.md — dnevnik stanja (agent ažurira na kraju svake sesije)

## Trenutno stanje

- Faza: usvojen „vidljiv proizvod prvo" plan (spec+plan u docs/superpowers/). Inkrement 1
  „Studio temelj + skelet dashboarda" GOTOV na grani `feat/studio-foundation` (7 commit-ova,
  sve kapije zelene, whole-branch review: READY WITH NITS) — čeka pregled vlasnika + merge u main.
- Urađeno u ink. 1: shadcn/lucide app-shell; slugify + resolveUniqueSlug (unit-testirani);
  createOrgForUser/getOrgForUser (org+membership+free sub, ručno verifikovano na PG-u);
  onboarding (ime studija → org+slug) + gate; dashboard skelet (empty state + javni share link)
- STRATEŠKI ZAOKRET (sesija 4): pozicioniranje pomereno sa „$15k/21 dan MVP" na
  „AI rescue / poslednjih 20%"; nova ICP (founder zaglavljen sa AI-napravljenim MVP-om);
  ulaz audit→fix; Briefbox postaje BEFORE/AFTER demo za Loom, ne proizvod za prodaju.
  Build inkrementi ispod se nastavljaju, ali sada kao dokazni materijal. Detalji: KONTEKST.md
- AI STUB / DEMO MODE inkrement GOTOV (sesija 5, SDD 3 taska + fix, final review clean):
  `AI_MODE=stub` default → nula Anthropic tokena tokom review-a demoa; stub izvodi strukturu
  iz unosa; `structureBrief` router (stub radi, live baca do ink.4); .env.example ažuran.
  Merguje se u main sa ink. 1 (25/25 testova zeleno).
- INK. 2 GOTOV (sesija 6, SDD 6 taskova + final-review fix, review clean, 35 testova):
  archivedAt kolona+migracija; status srpske labele; org-scoped queries/mutacije sa autorizacijom
  u SQL WHERE (+integracioni testovi); detalj /dashboard/[id] (sirovo vs strukturirano) + status/arhiva
  akcije; lista linkovi+badge+arhiva toggle; seed reset-safe demo nalog (demo@briefbox.app/demo-briefbox-2026).
  E2e smoke prošao. Merguje se u main + push.
- INK. 3 GOTOV (sesija 7, SDD 4 taska + final-review fix, review clean, 45 testova):
  getOrgBySlug; intake Zod šema + honeypot; createIntakeBrief (org po slug + structureBrief stub);
  javna ruta /b/[slug] (van (app), bez auth) + forma + server action. Honeypot autofill-safe (hp_field).
  E2e smoke: /b/demo-studio 200, /b/ne-postoji 404. Rate-limit/email izostavljeni (TODO connect).
  Gasi 404 na dashboard share link-u. Merguje se u main + push.
- INK. 4 GOTOV (sesija 8, SDD 5 taskova + final-review fix, review clean, 57 testova):
  @anthropic-ai/sdk + generičan lib/ai/client.ts (strict tool use, timeout, maxRetries:0);
  StructuredBrief Zod + strict-tool schema; structureBrief live grana (claude-sonnet-5) + fallback na stub
  (pad AI poziva ne obara app); updateBriefStructured (org-scoped); dugme "Strukturiraj ponovo" na detalju.
  Svi testovi mock-uju SDK (nula tokena); default AI_MODE=stub ostaje. Live opt-in za connect fazu.
  E2e smoke prošao. Merguje se u main + push.
- INK. 5 GOTOV (sesija 9, SDD 5 taskova + final-review fix, review clean, 66 testova):
  lib/billing/plan.ts (getSubscriptionPlan/setPlan demo stub); gating.ts (lockedBriefIds čista TDD +
  getLockInfo) — free limit 5/mesec, 6.+ zaključani (lead sačuvan), Pro otključava; paywall na detalju +
  lokot/banner na listi; upgradeToProAction (demo stub, org iz sesije); server-side lock enforce na svim
  mutation akcijama (restructure gejtuje AI pre poziva). Seed 7 briefova (2 zaključana). E2e smoke prošao.
  Pravi Stripe = connect faza (TODO connect na setPlan). Merguje se u main + push.
- Sledeće: connect faza (pravi ključevi + deploy + Loom): Stripe Checkout/webhooks/portal, Upstash rate-limit,
  Resend email, Anthropic live, Google OAuth, Vercel/Coolify deploy. + AI predlog odgovora (Pro-only) kad zatreba;
  paralelno: 8-nedeljni instrumentovan GTM plan (audit→fix, nedeljni signali, tačke odluke)
- Otvoreno: shadcn base=`radix/nova` (potvrditi branding);
  RATE-LIMIT javnog intake-a izostavljen (honeypot jedina zaštita) — Must-fix pre javne ekspozicije (connect);
  deferred tech-debt: TOCTOU slug, try/catch u onboarding action;
  ink.2 minor — CI ne testira autorizacionu WHERE granu (skipIf bez .env.local; input-guard SE testira);
  Button/Badge globalno "use client"; seed orphan edge (suffiksiran slug);
  Coolify/Hetzner PG string · Google OAuth · Resend · Vercel · Anthropic · Stripe · Upstash
  ostaju za connect fazu; KONTEKST.md obrisati pre javnog repoa
- VAŽNO: repo koristi PNPM (ne npm) — komande su `pnpm ...`; push zahteva aktivan gh nalog Beeutifull
- Lokalni dev: Docker `briefbox-test-pg` (PG16, port 55432) pokrenut; .env.local podešen

## Istorija sesija

<!-- najnovije gore; format:
## [datum] Sesija N
- Urađeno: ...
- Sledeće: ...
- Otvoreno: ...
-->

## [2026-07-25] Sesija 11

- Urađeno: REBRAND na stacked_ identitet + engleski (US tržište). Izvučeni brend
  tokeni iz ~/Desktop/mvp-landing: near-black #050505, lime akcent #52d827, Switzer
  (self-hosted woff2) + JetBrains Mono. Wordmark BRIEFBOX_ (mono + lime `_`),
  corner-bracket labeli, lime-gradijent CTA (variant="lime"). Sve stranice prevedene
  na engleski (landing, auth, dashboard+detalj, intake, onboarding, header, statusi,
  server poruke; datumi en-US). Seed: 8 američkih klijenata na engleskom sa ručnim
  strukturama. PR #2 → main (CI zelen), Coolify redeploy, prod re-seed (PG izložen pa
  zatvoren). Vizuelno verifikovano lokalno i na prod-u. Sve kapije zelene (66 testova).
- Sledeće: HTTPS + pravi domen za Loom; connect faza (Stripe/Resend/Anthropic live/OAuth).
- Otvoreno: Coolify API token — VLASNIK DA GA REVOKUJE. Deploy je HTTP (sslip.io).

## [2026-07-25] Sesija 10

- Urađeno: CI popravljen i zelen; deploy na Coolify/Hetzner (Docker standalone + auto-migracije),
  app LIVE na `uwju77qsk1sv33maplrv1360.46.224.108.82.sslip.io` (stub mod, nula spoljnih ključeva).
  Product-grade dark SaaS redizajn SVIH stranica (Linear/Vercel, amber akcent, mono sirov vs
  strukturiran brief kao signature) + realan seed (8 haotičnih zahteva sa ručnim strukturama →
  before/after pokazuje AI vrednost). PR #1 → main (CI zelen). Prod re-seed-ovan (PG privremeno
  izložen pa zatvoren). Sve kapije zelene lokalno i na CI.
- Sledeće: HTTPS + pravi domen za Loom snimak; opciono live-AI toggle tokom snimanja; connect faza.
- Otvoreno: Coolify API token je jednokratan — VLASNIK DA GA REVOKUJE. Deploy nema HTTPS (sslip.io http).

## [2026-07-24] Sesija 9

- Urađeno: Ink. 5 plan gating + paywall (brainstorming → spec → plan → SDD 5 taskova + final-review fix).
  getSubscriptionPlan/setPlan (demo-upgrade stub), lockedBriefIds (čista TDD, kritičan modul) + getLockInfo,
  paywall na detalju (conditional render), lokot/banner na listi, upgradeToProAction, seed 7 briefova.
  Free limit 5/mesec; 6.+ zaključani iza paywall-a; Pro otključava sve. Final review: mutation akcije nisu
  proveravale lock server-side (paywall se zaobilazio, restructure trošio AI) → lock check u sve 3 akcije.
  66/66 testova, e2e smoke. Mergovano u main + push.
- Sledeće: connect faza (pravi ključevi + deploy + Loom).
- Otvoreno: pravi Stripe (Checkout/webhooks/portal) = connect faza (TODO connect na setPlan). Repo je PNPM.

## [2026-07-24] Sesija 8

- Urađeno: Ink. 4 AI live strukturiranje (brainstorming → spec → plan uz claude-api skill → SDD 5 taskova + final-review fix).
  Generičan Anthropic wrapper (strict tool use, timeout, maxRetries:0), StructuredBrief Zod+tool schema,
  live grana claude-sonnet-5 sa fallback na stub (nikad ne obara app), updateBriefStructured, dugme "Strukturiraj ponovo".
  Final review: maxRetries množio timeout (~45s) → maxRetries:0; + request-shape assert test. 57/57 testova, mock (nula tokena).
  Mergovano u main + push.
- Sledeće: ink. 5 (gating/paywall).
- Otvoreno: live grana nije e2e-testirana bez ANTHROPIC_API_KEY (connect faza); default stub. Repo je PNPM.

## [2026-07-24] Sesija 7

- Urađeno: Ink. 3 javni intake (brainstorming → spec → plan → SDD 4 taska + final-review fix).
  getOrgBySlug, intake Zod šema + honeypot, createIntakeBrief (structureBrief stub), javna ruta
  /b/[slug] (van (app), bez auth) + forma + server action. Final review: honeypot "company" →
  autofill rizik (tiho izgubljen lead) → preimenovan u hp_field + try/catch. 45/45 testova, e2e smoke.
  Mergovano u main + push. (Task 4 implementer subagent pao na API grešci posle commita — controller verifikovao.)
- Sledeće: ink. 4 (AI live wrapper).
- Otvoreno: rate-limit javnog intake-a (TODO connect) — Must-fix pre javne ekspozicije. Repo je PNPM.

## [2026-07-24] Sesija 6

- Urađeno: Ink. 2 (brainstorming → spec → plan → SDD 6 taskova + final-review fix).
  Brief detalj stranica (sirovo vs strukturirano), promena statusa + arhiva (server akcije,
  autorizacija u SQL WHERE), lista sa linkovima/badge/arhiva-toggle, reset-safe seed demo naloga.
  Final review našao blokirajući bug (nevalidan UUID → 500) → popravljen UUID guard-om + CI test.
  E2e smoke sa demo nalogom prošao. 35/35 testova. Mergovano u main + push.
- Sledeće: ink. 3 (javni intake /b/[slug]).
- Otvoreno: CI ne testira autorizacionu WHERE granu (integracioni skipIf bez .env.local);
  Button/Badge globalno "use client"; seed orphan edge. Repo je PNPM. Demo: demo@briefbox.app.

## [2026-07-24] Sesija 5

- Urađeno: AI stub / demo mode (brainstorming → spec → plan → SDD 3 taska + final-review fix).
  `aiMode()` env prekidač (lib/ai, default stub), `stubStructuredBrief` (deterministički iz unosa),
  `structureBrief` router (features/briefs). Cilj: review demoa ne troši Anthropic tokene.
  Final review našao i bug u regexu (proždirao vodeće cifre "3 banera") → popravljen `stripListMarker`
  helperom + regresioni testovi. 25/25 testova, tsc+eslint clean. Spec/plan u docs/superpowers/.
- Sledeće: merge u main; pa ink. 2 (brief detalj/statusi/arhiva/seed).
- Otvoreno: live wrapper (lib/ai/client.ts) + Claude poziv tek u ink. 4; live-error bez code/cause.

## [2026-07-23] Sesija 4 (strateška — bez koda)

- Urađeno: repozicioniranje modela — sa „$15k/21 dan production-grade MVP"
  (aktivnost, komoditet, bol≠budžet) na „AI rescue / poslednjih 20%" (ishod,
  svež prostor). Nova ICP: founder koji je MVP napravio AI alatom i udario u zid.
  Ulaz = audit→fix (stackabilno), $15k MVP → up-market/kasnije. Kanal = zajednice
  gde se bol sam prijavljuje + teardown sadržaj. Ažurirani KONTEKST.md, SPEC.md
  (svrha demoa), IDEAS.md.
- Sledeće: 8-nedeljni instrumentovan GTM plan (offer audit→fix, nedeljni signali,
  tačke odluke); reframe landing poruke; Briefbox Loom kao before/after.
- Otvoreno: tačan pricing audit/fix · koliko sati nedeljno · koje 2–3 zajednice
  prve · da li Briefbox ostaje demo ili se pravi poseban „rescue" demo.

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
