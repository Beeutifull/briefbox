# AI stub / demo mode — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** F2 AI strukturiranje ima bezbedan default (`AI_MODE=stub`) koji vraća uverljivu, deterministički izvedenu strukturu bez ijednog Claude poziva — pa review demo aplikacije ne troši tokene.

**Architecture:** Generični env prekidač `aiMode()` u `lib/ai` bira mod. Domenski ulaz `structureBrief(input)` u `features/briefs` rutira: u `stub` modu poziva čistu funkciju `stubStructuredBrief` (nula mreže); u `live` modu baca jasnu grešku dok live Claude wrapper ne stigne u ink. 4. Poštuje granicu repoa: `lib/` ne importuje `features/`.

**Tech Stack:** TypeScript (strict), Vitest, Next.js App Router. Bez novih zavisnosti.

## Global Constraints

- TypeScript strict, **nula `any`** — svaki tip eksplicitan.
- `lib/` (generično) NE SME da importuje `features/` (domensko). Obrnuto je dozvoljeno.
- Vitest samo za biznis logiku (ovde: čista stub funkcija + env helper).
- Kapije zelene posle svakog taska: `npx tsc --noEmit`, `npx eslint .`, `npx vitest run`.
- Komentari i domenski string-ovi na srpskom (uz dijakritike).
- Tajni ključevi nikad na klijentu; `.env.example` se održava ažurnim.

---

### Task 1: `stubStructuredBrief` — deterministička čista funkcija

**Files:**

- Modify: `src/features/briefs/schema.ts` (dodaj `StructureBriefInput` tip pored `StructuredBrief`)
- Create: `src/features/briefs/stub-structured-brief.ts`
- Test: `src/features/briefs/stub-structured-brief.test.ts`

**Interfaces:**

- Consumes: `StructuredBrief` (postoji u `src/features/briefs/schema.ts`)
- Produces:
  - `type StructureBriefInput = { clientName: string; rawRequest: string; deadline?: string | null; budget?: string | null }`
  - `function stubStructuredBrief(input: StructureBriefInput): StructuredBrief`

- [ ] **Step 1: Dodaj `StructureBriefInput` tip u schema.ts**

U `src/features/briefs/schema.ts`, odmah ispod `StructuredBrief` tipa, dodaj:

```ts
/** Ulaz za strukturiranje briefa (F2) — stub i live dele isti oblik. */
export type StructureBriefInput = {
  clientName: string;
  rawRequest: string;
  deadline?: string | null;
  budget?: string | null;
};
```

- [ ] **Step 2: Napiši padajuće testove**

Kreiraj `src/features/briefs/stub-structured-brief.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { stubStructuredBrief } from "@/features/briefs/stub-structured-brief";
import type { StructureBriefInput } from "@/features/briefs/schema";

const base: StructureBriefInput = {
  clientName: "Ana",
  rawRequest: "Treba mi novi sajt.",
};

describe("stubStructuredBrief", () => {
  it("deterministički: isti ulaz daje identičan izlaz", () => {
    expect(stubStructuredBrief(base)).toEqual(stubStructuredBrief(base));
  });

  it("scope je prva rečenica unosa", () => {
    const out = stubStructuredBrief({
      ...base,
      rawRequest: "Redizajn logotipa. Treba i vizit karta.",
    });
    expect(out.scope).toBe("Redizajn logotipa.");
  });

  it("izvlači deliverables iz nabrajanja", () => {
    const out = stubStructuredBrief({
      ...base,
      rawRequest: "- Logo\n- Vizit karta\n- Memorandum",
    });
    expect(out.deliverables).toEqual(["Logo", "Vizit karta", "Memorandum"]);
  });

  it("bez roka i budžeta: postavlja oba otvorena pitanja", () => {
    const out = stubStructuredBrief(base);
    expect(out.openQuestions).toContain("Koji je željeni rok?");
    expect(out.openQuestions).toContain("Koliki je okvirni budžet?");
    expect(out.deadline).toBeNull();
    expect(out.budget).toBeNull();
  });

  it("sa rokom i budžetom: prosleđuje ih i nema tih pitanja", () => {
    const out = stubStructuredBrief({
      ...base,
      deadline: "2026-09-01",
      budget: "2000 EUR",
    });
    expect(out.deadline).toBe("2026-09-01");
    expect(out.budget).toBe("2000 EUR");
    expect(out.openQuestions).toEqual([]);
  });

  it("procena raste sa brojem deliverables", () => {
    expect(stubStructuredBrief(base).sizeEstimate).toBe("S");
    const many = stubStructuredBrief({
      ...base,
      rawRequest: "- a\n- b\n- c\n- d\n- e",
    });
    expect(many.sizeEstimate).toBe("L");
  });

  it("nikad ne baca na praznom unosu i vraća validan objekat", () => {
    const out = stubStructuredBrief({ clientName: "", rawRequest: "" });
    expect(out.scope.length).toBeGreaterThan(0);
    expect(out.deliverables.length).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 3: Pokreni testove — moraju da padnu**

Run: `npx vitest run src/features/briefs/stub-structured-brief.test.ts`
Expected: FAIL — `stubStructuredBrief` ne postoji (module not found).

- [ ] **Step 4: Implementiraj čistu funkciju**

Kreiraj `src/features/briefs/stub-structured-brief.ts`:

```ts
import type {
  StructureBriefInput,
  StructuredBrief,
} from "@/features/briefs/schema";

/**
 * Deterministički izvodi strukturu briefa iz sirovog unosa — bez ijednog
 * AI poziva. Koristi se kad je AI_MODE=stub (default), pa demo/review ne
 * troši tokene. Nikad ne baca: uvek vrati validan StructuredBrief.
 */
export function stubStructuredBrief(
  input: StructureBriefInput,
): StructuredBrief {
  const raw = input.rawRequest.trim();

  // scope = prva rečenica (do . ! ? ili novog reda), fallback ako je prazno
  const firstSentence = raw.split(/(?<=[.!?])\s+|\n+/)[0]?.trim() ?? "";
  const scope =
    firstSentence.length > 0 ? firstSentence : "Opis posla nije unet.";

  // deliverables = očišćene stavke iz nabrajanja/redova; fallback na scope
  const items = raw
    .split(/\n+/)
    .map((line) => line.replace(/^[\s\-*•\d.)]+/, "").trim())
    .filter((line) => line.length > 0);
  const deliverables = items.length > 1 ? items : [scope];

  const openQuestions: string[] = [];
  if (!input.deadline) openQuestions.push("Koji je željeni rok?");
  if (!input.budget) openQuestions.push("Koliki je okvirni budžet?");

  const sizeEstimate: StructuredBrief["sizeEstimate"] =
    deliverables.length >= 5 || raw.length > 600
      ? "L"
      : deliverables.length >= 2 || raw.length > 200
        ? "M"
        : "S";

  return {
    scope,
    deliverables,
    deadline: input.deadline ?? null,
    budget: input.budget ?? null,
    openQuestions,
    sizeEstimate,
  };
}
```

- [ ] **Step 5: Pokreni testove — moraju da prođu**

Run: `npx vitest run src/features/briefs/stub-structured-brief.test.ts`
Expected: PASS (7 testova).

- [ ] **Step 6: Kapije**

Run: `npx tsc --noEmit && npx eslint src/features/briefs/stub-structured-brief.ts src/features/briefs/stub-structured-brief.test.ts src/features/briefs/schema.ts`
Expected: bez grešaka.

- [ ] **Step 7: Commit**

```bash
git add src/features/briefs/stub-structured-brief.ts src/features/briefs/stub-structured-brief.test.ts src/features/briefs/schema.ts
git commit -m "feat(briefs): deterministic stubStructuredBrief (zero-token AI stub)"
```

---

### Task 2: `aiMode()` — generični env prekidač

**Files:**

- Create: `src/lib/ai/mode.ts`
- Test: `src/lib/ai/mode.test.ts`
- Modify: `.env.example` (dodaj `AI_MODE`)

**Interfaces:**

- Consumes: `process.env.AI_MODE`
- Produces:
  - `type AiMode = "stub" | "live"`
  - `function aiMode(): AiMode` — default `"stub"` kad env nije postavljen; baca na nevalidnu vrednost.

- [ ] **Step 1: Napiši padajuće testove**

Kreiraj `src/lib/ai/mode.test.ts`:

```ts
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { aiMode } from "@/lib/ai/mode";

describe("aiMode", () => {
  const original = process.env.AI_MODE;
  afterEach(() => {
    if (original === undefined) delete process.env.AI_MODE;
    else process.env.AI_MODE = original;
  });

  it("default je 'stub' kad env nije postavljen", () => {
    delete process.env.AI_MODE;
    expect(aiMode()).toBe("stub");
  });

  it("prazan string tretira kao 'stub'", () => {
    process.env.AI_MODE = "";
    expect(aiMode()).toBe("stub");
  });

  it("vraća 'stub' i 'live' za validne vrednosti", () => {
    process.env.AI_MODE = "stub";
    expect(aiMode()).toBe("stub");
    process.env.AI_MODE = "live";
    expect(aiMode()).toBe("live");
  });

  it("baca na nevalidnu vrednost (fail-fast, sprečava tihi live)", () => {
    process.env.AI_MODE = "on";
    expect(() => aiMode()).toThrow(/AI_MODE/);
  });
});
```

- [ ] **Step 2: Pokreni testove — moraju da padnu**

Run: `npx vitest run src/lib/ai/mode.test.ts`
Expected: FAIL — `aiMode` ne postoji.

- [ ] **Step 3: Implementiraj helper**

Kreiraj `src/lib/ai/mode.ts`:

```ts
export type AiMode = "stub" | "live";

/**
 * Bira AI mod iz env-a. Default je "stub" (nula tokena) — "live" (pravi
 * Claude poziv) je opt-in, pali se ručno samo pri snimanju/testiranju.
 * Nevalidna vrednost baca, da se live nikad ne uključi slučajno.
 */
export function aiMode(): AiMode {
  const value = process.env.AI_MODE;
  if (value === undefined || value === "" || value === "stub") return "stub";
  if (value === "live") return "live";
  throw new Error(
    `Nevalidan AI_MODE: "${value}" (očekivano "stub" ili "live")`,
  );
}
```

- [ ] **Step 4: Pokreni testove — moraju da prođu**

Run: `npx vitest run src/lib/ai/mode.test.ts`
Expected: PASS (4 testa).

- [ ] **Step 5: Ažuriraj `.env.example`**

Dodaj u `.env.example` (na kraj):

```
# AI mod: "stub" (default, nula tokena — bezbedno za demo/review) ili
# "live" (pravi Claude poziv; pali se ručno samo pri snimanju/testiranju).
AI_MODE=stub
# Anthropic ključ — potreban samo kad je AI_MODE=live.
ANTHROPIC_API_KEY=
```

- [ ] **Step 6: Kapije**

Run: `npx tsc --noEmit && npx eslint src/lib/ai/mode.ts src/lib/ai/mode.test.ts`
Expected: bez grešaka.

- [ ] **Step 7: Commit**

```bash
git add src/lib/ai/mode.ts src/lib/ai/mode.test.ts .env.example
git commit -m "feat(ai): aiMode env switch (default stub) + .env.example"
```

---

### Task 3: `structureBrief` — domenski router

**Files:**

- Create: `src/features/briefs/structure-brief.ts`
- Test: `src/features/briefs/structure-brief.test.ts`

**Interfaces:**

- Consumes:
  - `aiMode` iz `@/lib/ai/mode` (Task 2)
  - `stubStructuredBrief`, `StructureBriefInput` iz `@/features/briefs/*` (Task 1)
  - `StructuredBrief` iz `@/features/briefs/schema`
- Produces:
  - `async function structureBrief(input: StructureBriefInput): Promise<StructuredBrief>`

- [ ] **Step 1: Napiši padajuće testove**

Kreiraj `src/features/briefs/structure-brief.test.ts`:

```ts
import { afterEach, describe, expect, it } from "vitest";
import { structureBrief } from "@/features/briefs/structure-brief";
import { stubStructuredBrief } from "@/features/briefs/stub-structured-brief";
import type { StructureBriefInput } from "@/features/briefs/schema";

const input: StructureBriefInput = {
  clientName: "Ana",
  rawRequest: "- Logo\n- Vizit karta",
  budget: "1500 EUR",
};

describe("structureBrief", () => {
  const original = process.env.AI_MODE;
  afterEach(() => {
    if (original === undefined) delete process.env.AI_MODE;
    else process.env.AI_MODE = original;
  });

  it("u stub modu vraća isti rezultat kao čista stub funkcija", async () => {
    process.env.AI_MODE = "stub";
    await expect(structureBrief(input)).resolves.toEqual(
      stubStructuredBrief(input),
    );
  });

  it("default (env nepostavljen) je stub", async () => {
    delete process.env.AI_MODE;
    await expect(structureBrief(input)).resolves.toEqual(
      stubStructuredBrief(input),
    );
  });

  it("u live modu baca dok live wrapper ne stigne (ink. 4)", async () => {
    process.env.AI_MODE = "live";
    await expect(structureBrief(input)).rejects.toThrow(/live/);
  });
});
```

- [ ] **Step 2: Pokreni testove — moraju da padnu**

Run: `npx vitest run src/features/briefs/structure-brief.test.ts`
Expected: FAIL — `structureBrief` ne postoji.

- [ ] **Step 3: Implementiraj router**

Kreiraj `src/features/briefs/structure-brief.ts`:

```ts
import { aiMode } from "@/lib/ai/mode";
import { stubStructuredBrief } from "@/features/briefs/stub-structured-brief";
import type {
  StructureBriefInput,
  StructuredBrief,
} from "@/features/briefs/schema";

/**
 * Jedini ulaz za F2 strukturiranje. U stub modu (default) vraća
 * deterministički izvedenu strukturu bez ijednog poziva. Live grana (pravi
 * Claude poziv preko lib/ai) stiže u ink. 4.
 */
export async function structureBrief(
  input: StructureBriefInput,
): Promise<StructuredBrief> {
  if (aiMode() === "stub") {
    return stubStructuredBrief(input);
  }
  throw new Error(
    "AI_MODE=live nije još implementiran (live wrapper — ink. 4).",
  );
}
```

- [ ] **Step 4: Pokreni testove — moraju da prođu**

Run: `npx vitest run src/features/briefs/structure-brief.test.ts`
Expected: PASS (3 testa).

- [ ] **Step 5: Kapije (ceo paket)**

Run: `npx tsc --noEmit && npx eslint . && npx vitest run`
Expected: bez grešaka; svi testovi zeleni.

- [ ] **Step 6: Commit**

```bash
git add src/features/briefs/structure-brief.ts src/features/briefs/structure-brief.test.ts
git commit -m "feat(briefs): structureBrief router (stub default, live deferred to ink.4)"
```

---

## Van opsega ovog plana (napomene, ne taskovi)

- **`lib/ai/client.ts` (live Claude wrapper, timeout+fallback+structured output)** — ostatak ink. 4. Nije blokada za troškove jer je default stub; live grana routera trenutno svesno baca.
- **Seed demo naloga** — ink. 2. Seedovani briefovi popunjavaju `structured` pozivom `stubStructuredBrief` (nula tokena).
- **Zod validacija ulaza** — na javnom intake-u (`/b/[slug]`, ink. 3), pre nego što se `StructureBriefInput` sastavi.

## Self-Review

- **Spec coverage:** „AI_MODE stub default" → Task 2; „stub izveden iz unosa" → Task 1; „router stub/live uz granice modula" → Task 3; „.env" → Task 2; „testiranje stub+aiMode" → Task 1+2. Seed i live wrapper eksplicitno odloženi u napomenama (drugi inkrementi). ✓
- **Placeholder scan:** svi koraci imaju konkretan kod/komande; nema TBD/TODO. ✓
- **Type consistency:** `StructureBriefInput` (Task 1, schema.ts) i `StructuredBrief` (postojeći) korišćeni identično u Task 1/3; `aiMode()`/`AiMode` (Task 2) korišćeni u Task 3; imena funkcija poklapaju se kroz taskove. ✓
