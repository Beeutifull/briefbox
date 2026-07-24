# Dizajn: „vidljiv proizvod prvo" — nastavak briefbox demoa

Datum: 2026-07-23
Status: odobren dizajn (čeka pregled spec-a pre pisanja plana)

## Kontekst i cilj

`briefbox` je demo za MVP studio (vidi `SPEC.md`, `KONTEKST.md`). Svrha demoa je
dokaz brzine → **Loom video** koji nosi outbound prodaju. Loom prodaje **vidljiv
proizvod** (javni intake → AI-strukturiran brief → dashboard), ne „vodovod" iza
njega (auth, mejlovi, naplata).

Zato gradimo **vidljivi tok prvo**, a stvarno povezivanje eksternih servisa
zbijamo u jednu „connect" fazu na kraju. Trenutno stanje (vidi `PROGRESS.md`):
Dan 1 koraci 0–3 gotovi — repo+CI, šema, Better Auth jezgro (signup/login/session)
verifikovani lokalno. `components/ui` prazan (nema shadcn), nema eksternih deps
(Anthropic/Stripe/Resend/Upstash/Sentry).

Ključna posledica: auth email+lozinka **već radi lokalno**, pa vidljivi proizvod
ne zavisi ni od jednog eksternog servisa.

## Princip 1 — arhitektura granice „stub sad / poveži kasnije"

Svaki eksterni servis stoji iza porta u `lib/` sa stub implementacijom sada.
Pravu implementaciju dodajemo u „connect" fazi i biramo je po **prisustvu env
ključa** uz graciozan fallback na stub. Ovo se poklapa sa `SPEC`-om koji ionako
zahteva da pad AI poziva ne obori aplikaciju — fallback je feature, ne samo stub.

| Servis          | Port             | Sada (stub)                                                      | Connect faza                                   |
| --------------- | ---------------- | ---------------------------------------------------------------- | ---------------------------------------------- |
| Resend          | `lib/emails`     | loguje u konzolu, vraća uspeh                                    | pravi `send` preko Resend                      |
| Anthropic       | `lib/ai`         | vraća fixture `StructuredBrief` + realan timeout/fallback ugovor | pravi Claude poziv (Sonnet, structured output) |
| Upstash         | `lib/rate-limit` | no-op limiter (uvek dozvoli)                                     | sliding window                                 |
| Stripe          | `lib/billing`    | **gating logika realna + testirana**; checkout/webhook stub      | pravi Checkout/portal/webhooks                 |
| Google OAuth    | `lib/auth`       | isključen (email+lozinka radi)                                   | dodaje se social provider                      |
| Sentry / Vercel | —                | —                                                                | tek u connect fazi                             |

Pravila:

- Port izlaže usko, tipizovano API (npr. `sendOwnerBriefNotification(...)`,
  `structureBrief(raw): Promise<StructuredBrief | null>`), consumer ne zna koja
  je implementacija iza.
- Stub nikad ne baca zbog nedostatka ključa; vraća bezbedan rezultat (email:
  „ok, logovano"; AI: `null` → UI pada na `rawRequest`; rate-limit: dozvoli).
- Prava impl. se uključuje samo ako env ključ postoji; inače ostaje stub.

## Princip 2 — dekompozicija (redosled: vidljivi tok prvo)

Svaki inkrement dobija svoj plan → male korake → pregled diff-a (`CLAUDE.md`).

1. **Studio temelj + skelet dashboarda** _(ovaj spec, detaljno dole)_
2. **Životni ciklus briefa** — detalj, promena statusa, arhiva, seed
3. **Javni intake `/b/[slug]`** — forma, Zod, honeypot, upis (`new`), stub
   rate-limit + stub mejl vlasniku, potvrda na ekranu
4. **AI strukturiranje** — `lib/ai` stub + fallback, „sirovo vs strukturirano"
   UI _(TDD na fallback/timeout)_
5. **Plan gating** — free 5 briefova/mes, paywall ekran _(kritično, TDD; Stripe
   se povezuje u connect fazi)_
6. **CONNECT faza** — pravi ključevi (Resend, Google OAuth, Anthropic, Stripe,
   Upstash), Sentry, Vercel deploy (fra1), pa snimanje Looma

## Prvi inkrement (detaljno) — „Studio temelj + skelet dashboarda"

### Šta radi

Posle signup-a korisnik bira ime studija; sistem kreira njegov org sa javnim
slug-om i vodi ga na dashboard gde vidi (za sada praznu) listu briefova. Javni
link `/b/[slug]` time „postoji" (sama forma dolazi u inkrementu 3).

### Komponente i tok podataka

- **Onboarding gate:** u `(app)` layout-u, ako ulogovani user nema `membership`
  → redirect na `/onboarding`. Ekran „ime studija" (react-hook-form + Zod).
- **Server action `createStudio(name)`:** u jednoj transakciji kreira `org`
  (sa slug-om), `membership(role: owner)`, `subscription(plan: free)`; redirect
  na `/dashboard`. Idempotentno-svesno: ako user već ima org, ne pravi drugi.
- **App shell:** shadcn init (`button`, `input`, `card`, `badge`,
  `dropdown-menu`), `lucide-react`; nav sa imenom studija, linkom ka javnoj
  formi (`/b/[slug]`), sign-out (postoji).
- **Dashboard:** server komponenta učita briefove za `orgId` iz sesije,
  sortirano `createdAt desc`. Sada: **empty state** („još nema zahteva — podeli
  svoj link" + kopiraj-link dugme).

### Granice / testovi

- **`slugify(name)` — čista funkcija** (kebab-case, ASCII, kolizije → sufiks):
  unit test (Vitest). Ovo je logika koja mora biti tačna.
- **`createStudio` server action:** test da atomično kreira org+membership+
  subscription i da je slug unique pri koliziji imena.
- **UI:** bez testova (light), po `CLAUDE.md` (Vitest samo biznis logika).

### Van obima ovog inkrementa

Brief detalj/statusi (ink. 2), javna forma i upis briefa (ink. 3), AI (ink. 4),
gating/paywall (ink. 5), bilo koji eksterni ključ ili deploy (connect faza).

### Bez eksternih zavisnosti

Radi na lokalnom PG-u (`briefbox-test-pg`, port 55432) koji je već podešen u
`.env.local`. Nove deps su lokalne (shadcn/radix/cva/clsx/tailwind-merge/lucide),
ne eksterni servisi.

## Kapije kvaliteta (posle svakog koraka)

`pnpm typecheck` (strict, nula any) · `pnpm lint` · `pnpm test` · CI zelen.
