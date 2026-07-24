# Dizajn — Inkrement 4: AI live strukturiranje

Datum: 2026-07-24

## Cilj

Popuniti live granu `structureBrief`-a: pravi Claude (Sonnet) poziv sa
structured output-om, uz timeout i fallback na deterministički stub. Vlasnik
može ručno da okine strukturiranje jednog briefa („Strukturiraj ponovo") —
before/after materijal za Loom. Default ostaje `AI_MODE=stub` (nula tokena);
live je opt-in.

Uklapa se u „AI rescue" demo: live strukturiranje je vidljiv „AI popravlja
haotičan zahtev" trenutak.

## Opseg (odobreno)

U ink. 4: `lib/ai/client.ts` (generičan Anthropic wrapper), StructuredBrief Zod
šema, `structureBrief` live grana (+ fallback), `updateBriefStructured` mutacija,
dugme „Strukturiraj ponovo" na detalju, `@anthropic-ai/sdk` zavisnost.

Van opsega: AI predlog odgovora klijentu (Pro-only) → ink. 5 (uz gating); pravi
ključ / deploy / Loom snimanje → connect faza.

## 1. `lib/ai/client.ts` — generičan Anthropic wrapper (GENERIČNO)

Zbog granice repoa (`lib/` NE sme `features/`), wrapper je domenski-neutralan i
ne zna za brief:

```ts
runStructuredCompletion(params: {
  system: string;
  userPrompt: string;
  tool: { name: string; description: string; inputSchema: Record<string, unknown> }; // JSON schema
  model: string;
  timeoutMs: number;
}): Promise<unknown>
```

- Zove Claude (Sonnet) sa jednim forsiranim tool-om (`tool_choice` = taj tool) →
  structured output. Vraća **sirov tool input kao `unknown`** (parsiranje/validacija
  na pozivaocu — wrapper ne zna oblik).
- Timeout preko `AbortSignal` (npr. `AbortSignal.timeout(timeoutMs)`), prosleđen
  SDK pozivu.
- **Baca** na: API grešku, timeout (abort), ili ako odgovor ne sadrži očekivani
  `tool_use` blok.
- Lazy singleton Anthropic klijent (isti obrazac kao `lib/db`/`lib/auth`) — čita
  `ANTHROPIC_API_KEY`; import modula nikad ne puca na build-u.
- Tačan model id, SDK API oblik (messages.create, tool_use parsiranje) i timeout
  mehanika se potvrđuju u planu preko **claude-api** skilla.

## 2. StructuredBrief Zod šema (features/briefs, DOMENSKO)

`StructuredBrief` je trenutno samo TS tip (schema.ts). Dodajemo Zod šemu
(`structuredBriefSchema`) koja:
- validira AI izlaz pre nego što se tretira kao `StructuredBrief`,
- služi kao izvor `inputSchema` (JSON schema) za tool (npr. preko `zod-to-json-schema`
  ili ručno definisan JSON schema objekat — odluka u planu).

Polja i tip moraju ostati identični postojećem `StructuredBrief`
(scope, deliverables[], deadline|null, budget|null, openQuestions[], sizeEstimate
S/M/L). Tip se izvodi iz Zod šeme ili se doda compile-time provera usklađenosti.

## 3. `structureBrief` live grana (features/briefs/structure-brief.ts)

Popunjava granu koja sad baca „nije implementirano". Ponašanje:

```
if aiMode() === "stub": return stubStructuredBrief(input)   // nepromenjeno
// live:
try {
  const raw = await runStructuredCompletion({ system, userPrompt(input),
    tool: { name, description, inputSchema }, model, timeoutMs });
  return structuredBriefSchema.parse(raw);                   // validacija
} catch {
  return stubStructuredBrief(input);                          // FALLBACK
}
```

- Prompt (system + userPrompt iz `input`) je domenski, živi u features/briefs.
- Fallback pokriva SVE: timeout, API grešku, izostanak tool_use, i malformed/
  nevalidan izlaz. Aplikacija se nikad ne ruši; brief uvek dobije strukturu.
- Stub grana ostaje bajt-za-bajt ista.

## 4. `updateBriefStructured` mutacija (features/briefs/queries.ts)

```ts
updateBriefStructured(briefId: string, orgId: string, structured: StructuredBrief): Promise<boolean>
```

- Autorizacija u SQL WHERE (`and(eq(id), eq(orgId))`), UUID guard na vrhu (isti
  obrazac kao `updateBriefStatus`/`setBriefArchived`). Vraća `true` ako je red
  vlasnika ažuriran. Osvežava `updatedAt`.

## 5. Dugme „Strukturiraj ponovo" (/dashboard/[id])

- Server akcija `restructureBriefAction(briefId)` (u `dashboard/[id]/actions.ts`):
  org iz sesije → `getBriefForOrg(briefId, org.id)` (autorizacija; null → ne radi
  ništa) → `structured = await structureBrief({ clientName, rawRequest, deadline,
  budget iz briefa })` → `updateBriefStructured(briefId, org.id, structured)` →
  `revalidatePath`.
- Dugme na detalj stranici (form + bind briefId), pored postojećih akcija.
- U live modu → prava AI struktura (before/after); u stub modu → stub (bezopasno,
  isti rezultat). Uvek dostupno (ne skriva se po modu).

## 6. Env + zavisnost

- Nova dep: `@anthropic-ai/sdk`.
- Model + timeout kao konstante u `lib/ai/client.ts` (ili env `AI_MODEL`,
  `AI_TIMEOUT_MS` — odluka u planu; default vrednosti postavljene).
- `ANTHROPIC_API_KEY` već u `.env.example` (potreban samo kad je AI_MODE=live).

## 7. Testovi (Vitest, sa mock-om — nula pravih API poziva, nula tokena)

- `lib/ai/client`: mock `@anthropic-ai/sdk` → odgovor sa `tool_use` → vraća input;
  timeout/abort → baca; odgovor bez tool_use → baca.
- `structureBrief` live (AI_MODE=live u testu, mock wrapper/SDK): validan izlaz →
  `StructuredBrief`; wrapper baca → fallback na stub; malformed izlaz → fallback
  na stub. Stub mod (default) → i dalje čist stub bez poziva (postojeći test).
- `structuredBriefSchema`: prihvata validan oblik; odbija malformed (nedostaje
  polje, pogrešan sizeEstimate).
- `updateBriefStructured`: integracioni (skipIf, org-scoped) — menja vlasniku,
  odbija tuđi org, nevalidan UUID → false.

## Granice repoa

- `lib/ai/client.ts` → GENERIČNO (ne uvozi features/; ne zna za brief).
- Prompt, `structuredBriefSchema`, live grana, `updateBriefStructured`,
  `restructureBriefAction` → DOMENSKO (features/briefs, app dashboard).

## Definicija gotovog (ink. 4)

- `AI_MODE=stub` (default) → ponašanje nepromenjeno, nula tokena, svi testovi
  zeleni bez mreže.
- `AI_MODE=live` sa validnim ključem → nov intake i „Strukturiraj ponovo" daju
  pravu Claude strukturu; pad/timeout → tiho fallback na stub (bez rušenja).
- Dugme „Strukturiraj ponovo" radi org-scoped; tuđi brief se ne dira.
- `tsc --noEmit`, `eslint .`, `vitest run` zeleni; `next build` prolazi.
