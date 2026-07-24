# Dizajn — AI stub / demo mode (nula tokena tokom review-a)

Datum: 2026-07-24

## Problem

Kada neko pregleda demo Briefbox aplikacije, F2 (AI strukturiranje briefa)
bi pozivao Claude API i trošio vlasnikove tokene. Reviewer primarno gleda
**gotov demo nalog**, ali javni intake `/b/[slug]` je otvoren za sve — pa i
jedno živo slanje/klik može da košta. Cilj: review ne sme da košta ništa,
a demo i dalje mora da izgleda živo.

## Rešenje (odobreno)

AI ima dva moda, biran env prekidačem `AI_MODE`:

- `AI_MODE=stub` — **default svuda** (deploy, demo). Nula poziva ka Claude-u.
- `AI_MODE=live` — pravi Claude poziv. **Opt-in**, pali se ručno samo kad
  vlasnik snima Loom ili testira kvalitet prompta.

Stub je **izveden iz stvarnog unosa**: pročita `rawRequest` + polja klijenta
i deterministički mapira u `StructuredBrief` (obim, deliverables, rok, budžet,
otvorena pitanja, procena S/M/L). Tako izgleda uverljivo i kada reviewer sam
pošalje nov brief kroz javni intake — a ne košta ništa.

Uz to: **seed** puni demo nalog sa 5-6 briefova (raw + već upisana struktura),
pa reviewer odmah vidi „before/after" bez ijednog poziva.

Odbačeno: live + cache po hash-u unosa (preterano, i dalje plaća svaki nov unos).

## Granice modula (poštuje CLAUDE.md: `lib/` ne importuje `features/`)

- `lib/ai/mode.ts` — GENERIČNO. `aiMode(): "stub" | "live"` čita `AI_MODE`
  iz env-a (default `"stub"`). Zod validacija env vrednosti.
- `lib/ai/client.ts` — GENERIČNO. Anthropic wrapper sa timeout + fallback +
  structured output. Ne zna ništa o briefovima. (Puni se u live delu ink. 4;
  za rešavanje troškova nije na kritičnom putu jer je default stub.)
- `features/briefs/structure-brief.ts` — DOMENSKO. Jedan ulaz:
  ```ts
  export async function structureBrief(
    input: StructureBriefInput,
  ): Promise<StructuredBrief>;
  ```
  - ako `aiMode() === "stub"` → `stubStructuredBrief(input)` (domenska,
    deterministička, nula poziva)
  - inače → `lib/ai/client` sa brief promptom i `StructuredBrief` schemom
- `features/briefs/stub-structured-brief.ts` — DOMENSKO, čista funkcija.
  Deterministički izvodi `StructuredBrief` iz unosa. **Unit-testabilno bez
  mrežе** (isti ulaz → isti izlaz).

## Ponašanje stub-a (deterministički, iz unosa)

Ulaz: `{ clientName, rawRequest, deadline?, budget? }`.

- `scope` — sažetak iz `rawRequest` (npr. prva rečenica / skraćeno).
- `deliverables` — izvučene stavke iz `rawRequest` (redovi/nabrajanja); ako
  nema jasnih stavki, jedan generički unos izveden iz teksta.
- `deadline` / `budget` — prosleđeni ako postoje, inače `null`.
- `openQuestions` — deterministička pravila (npr. ako nema roka → pitanje o
  roku; ako nema budžeta → pitanje o budžetu).
- `sizeEstimate` — pragovi po dužini `rawRequest` / broju deliverables
  (S/M/L). Bez nasumičnosti.

Fokus: uverljivo i stabilno, ne „pametno". Nikad ne baca — uvek vrati validan
`StructuredBrief` (nikad ne obara javni intake).

## Env

`.env.example` dobija:

```
# AI mod: "stub" (default, nula tokena) ili "live" (pravi Claude poziv)
AI_MODE=stub
# Anthropic ključ — potreban samo kad je AI_MODE=live
ANTHROPIC_API_KEY=
```

## Testiranje

- `stubStructuredBrief` — unit testovi: deterministički izlaz; grananja za
  openQuestions (nema roka/budžeta); pragovi za S/M/L; nikad ne baca.
- `aiMode` — default je `"stub"` kad env nije postavljen; `"live"` kad jeste;
  nevalidna vrednost → jasna greška (ili safe default na `"stub"`).

## Uklapanje u plan

- Stub + `aiMode` + `structureBrief` router + env → **ink. 4** (bio je već
  planiran kao „AI strukturiranje, stub"); stub prosto postaje default.
- Seed demo naloga → **ink. 2** (seed je već u opsegu tog inkrementa); seedovani
  briefovi koriste `stubStructuredBrief` da popune `structured`.
- `lib/ai/client.ts` (live) → ostatak **ink. 4**, nije blokada za troškove.
