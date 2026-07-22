@AGENTS.md

# CLAUDE.md — konvencije repoa

## Uloge

Ti (agent) kucaš, vlasnik režira. Plan-mode first: za svaki feature prvo plan
(spec, edge cases, testovi koji dokazuju) → čekaš odobrenje → implementacija.
Mali koraci: svaki diff mora stati u 10 minuta ljudskog pregleda.

## Ritual sesije

1. Na startu: pročitaj SPEC.md i PROGRESS.md, nastavi odakle je stalo
2. Na kraju: upiši u PROGRESS.md (max 5 redova): šta je urađeno / šta je
   sledeće / šta je otvoreno
3. Svaka ideja van scope-a → IDEAS.md, nikad u kod

## Struktura: generično vs. domensko (NE MEŠATI u istim fajlovima)

Generično se posle vadi u template repo — sme da ga importuje domensko,
nikad obrnuto (`lib/` ne sme da importuje `features/`).

```
src/
  app/                      # rute — tanke, delegiraju u lib/ i features/
    (auth)/                 # login, signup, reset          [GENERIČNO]
    (app)/dashboard/        # dashboard freelancera         [DOMENSKO]
    b/[slug]/               # javni intake formular         [DOMENSKO]
    api/                    # route handleri (webhooks, auth) — tanki omotači
  lib/                      # GENERIČNO
    auth/                   # Better Auth config + helperi
    billing/                # Stripe klijent, webhook handleri, plan gating
    db/                     # Drizzle klijent + generična šema (users, orgs, memberships, subscriptions)
    emails/                 # Resend + React Email šabloni
    ai/                     # Anthropic omotač (timeout, fallback, structured output)
    rate-limit/             # Upstash helperi
  features/                 # DOMENSKO
    briefs/                 # brief model, statusi, domenska šema (briefs), AI prompt
    intake/                 # logika javnog formulara, validacione šeme
  components/
    ui/                     # shadcn/ui (kopirano u repo)   [GENERIČNO]
```

Test: ako preživljava u template repou bez izmene → `lib/` ili `components/ui/`.
Ako pominje "brief" ili "intake" → `features/`.

## Kritični moduli — posebna pravila

Auth flow, Stripe webhooks, plan gating:

- najmanji mogući koraci, TDD obavezan
- vlasnik čita svaku liniju pre merge-a
- webhook: verifikacija potpisa + idempotencija, uvek

## Kvalitet — kapije koje moraju biti zelene posle svakog koraka

`tsc --noEmit` (strict, nula any) · ESLint · Vitest · CI na svaki push

## Sigurnost

Tajni ključevi NIKAD na klijentu · `.env.example` se održava ažurnim ·
Zod validacija na svakom ulazu · rate limiting na javnim rutama

## UI

Tailwind + shadcn/ui (komponente se kopiraju u repo) + Origin UI blokovi ·
lucide ikonice · react-hook-form + Zod · bez teških UI biblioteka

## Stack odluke

Vidi SPEC.md sekciju Stack — odlučeno, ne predlažeš alternative.
