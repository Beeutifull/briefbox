# Inkrement 4 — AI live strukturiranje — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Popuniti live granu `structureBrief`-a pravim Claude (Sonnet) pozivom sa structured output-om, uz timeout i fallback na deterministički stub; dodati dugme „Strukturiraj ponovo" na detalj stranicu. Default ostaje `AI_MODE=stub` (nula tokena); live je opt-in.

**Architecture:** Generičan Anthropic wrapper u `lib/ai/client.ts` (strict tool use → structured output, timeout, baca na neuspeh). Domenska live grana u `features/briefs/structure-brief.ts` gradi brief prompt + StructuredBrief JSON schema, poziva wrapper, validira Zod-om, i na BILO koji neuspeh fallback-uje na stub. `updateBriefStructured` mutacija + `restructureBriefAction` na detalju.

**Tech Stack:** Next.js 16 App Router, TypeScript strict, `@anthropic-ai/sdk` (nova dep), Zod, Vitest. Repo koristi **pnpm**.

## Global Constraints

- TypeScript strict, **nula `any`** (i nula nesigurnog `as` osim compile-time `satisfies`). `noUncheckedIndexedAccess` uključen.
- Granice: `lib/ai/client.ts` je GENERIČAN — NE sme da importuje `features/`, ne zna za brief. Domenska logika (prompt, StructuredBrief schema, fallback) u `features/briefs`.
- **Model je `claude-sonnet-5`** — eksplicitan izbor iz SPEC F2 („Claude API (Sonnet)"), NE Opus. Koristi tačan ID string bez datumskog sufiksa.
- **Structured output preko strict tool use**: forsiran tool (`tool_choice: {type:"tool", name}`) sa `strict: true`, `input_schema` sa `additionalProperties: false` + sva polja u `required`. Vraća `tool_use.input` (validiran).
- `thinking: {type: "disabled"}` za brzu determinističku ekstrakciju (na Claude API forsiran tool_choice radi sa thinking off).
- Fallback pokriva SVE (timeout, API greška, nema tool_use, malformed/nevalidan izlaz) → `stubStructuredBrief(input)`. Aplikacija se nikad ne ruši.
- Default `AI_MODE=stub` → nijedan test ne sme da pravi pravi API poziv (mock svuda); nula tokena u CI.
- Komentari/prompt/tekst na srpskom (uz dijakritike). `ANTHROPIC_API_KEY` već u `.env.example`.
- Kapije posle svakog taska: `npx tsc --noEmit`, `npx eslint .`, `npx vitest run`; `npx next build` gde task dira rutu.

---

### Task 1: `@anthropic-ai/sdk` + generičan wrapper `lib/ai/client.ts`

**Files:**

- Modify: `package.json` (+ `pnpm-lock.yaml`) — dodaj `@anthropic-ai/sdk`
- Create: `src/lib/ai/client.ts`
- Test: `src/lib/ai/client.test.ts`

**Interfaces:**

- Produces:
  - `runStructuredCompletion(params: { system: string; userPrompt: string; tool: { name: string; description: string; inputSchema: Record<string, unknown> }; model: string; timeoutMs: number; maxTokens?: number }): Promise<unknown>`
  - Vraća `tool_use.input` (`unknown`); baca na: API greška, timeout, ili izostanak `tool_use` bloka.

- [ ] **Step 1: Instaliraj SDK**

Run: `pnpm add @anthropic-ai/sdk`

- [ ] **Step 2: Napiši padajuće testove (mock SDK)**

Kreiraj `src/lib/ai/client.test.ts`:

```ts
import { afterEach, describe, expect, it, vi } from "vitest";

// Mock @anthropic-ai/sdk: default export je klasa čija instanca ima messages.create.
const createMock = vi.fn();
vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    messages = { create: createMock };
  },
}));

import { runStructuredCompletion } from "@/lib/ai/client";

const params = {
  system: "sys",
  userPrompt: "user",
  tool: { name: "t", description: "d", inputSchema: { type: "object" } },
  model: "claude-sonnet-5",
  timeoutMs: 1000,
};

describe("runStructuredCompletion", () => {
  afterEach(() => createMock.mockReset());

  it("vraća tool_use.input kad odgovor sadrži tool_use blok", async () => {
    createMock.mockResolvedValue({
      content: [{ type: "tool_use", name: "t", input: { scope: "x" } }],
    });
    await expect(runStructuredCompletion(params)).resolves.toEqual({
      scope: "x",
    });
  });

  it("baca kad nema tool_use bloka", async () => {
    createMock.mockResolvedValue({ content: [{ type: "text", text: "nema" }] });
    await expect(runStructuredCompletion(params)).rejects.toThrow(/tool_use/);
  });

  it("propušta grešku poziva (npr. timeout)", async () => {
    createMock.mockRejectedValue(new Error("timeout"));
    await expect(runStructuredCompletion(params)).rejects.toThrow(/timeout/);
  });
});
```

- [ ] **Step 3: Pokreni — mora da padne**

Run: `npx vitest run src/lib/ai/client.test.ts`
Expected: FAIL — `@/lib/ai/client` ne postoji.

- [ ] **Step 4: Implementiraj**

Kreiraj `src/lib/ai/client.ts`:

```ts
import Anthropic from "@anthropic-ai/sdk";

// Lazy singleton (kao lib/db/lib/auth) — import ne sme da puca na build-u
// kad ANTHROPIC_API_KEY nije postavljen (stub mod ga nikad ne poziva).
let _client: Anthropic | null = null;
function getClient(): Anthropic {
  _client ??= new Anthropic(); // čita ANTHROPIC_API_KEY iz env-a
  return _client;
}

/**
 * Generičan structured-output poziv: forsira jedan strict tool i vraća njegov
 * validiran `input` (sirov `unknown` — parsiranje/validacija oblika na pozivaocu).
 * Baca na API grešku, timeout, ili ako odgovor ne sadrži tool_use blok.
 * Domenski-neutralno (ne zna za brief).
 */
export async function runStructuredCompletion(params: {
  system: string;
  userPrompt: string;
  tool: {
    name: string;
    description: string;
    inputSchema: Record<string, unknown>;
  };
  model: string;
  timeoutMs: number;
  maxTokens?: number;
}): Promise<unknown> {
  const response = await getClient().messages.create(
    {
      model: params.model,
      max_tokens: params.maxTokens ?? 2048,
      thinking: { type: "disabled" },
      system: params.system,
      messages: [{ role: "user", content: params.userPrompt }],
      tools: [
        {
          name: params.tool.name,
          description: params.tool.description,
          input_schema: params.tool.inputSchema,
          strict: true,
        },
      ],
      tool_choice: { type: "tool", name: params.tool.name },
    },
    { timeout: params.timeoutMs },
  );

  const toolUse = response.content.find((b) => b.type === "tool_use");
  if (!toolUse || toolUse.type !== "tool_use") {
    throw new Error("Odgovor ne sadrži tool_use blok");
  }
  return toolUse.input;
}
```

Napomena za implementera: `input_schema`/`strict` polja se prosleđuju SDK tipu `Tool`. Ako `tsc` prijavi da `strict` ili `thinking`/`tool_choice` polje ne postoji na tipu u instaliranoj verziji SDK-a, proveri tačan oblik u `node_modules/@anthropic-ai/sdk` (README skilla potvrđuje: `strict: true` je top-level polje na tool definiciji; `thinking: {type:"disabled"}` i `tool_choice: {type:"tool", name}` su podržani). Ne koristi `as any`.

- [ ] **Step 5: Pokreni — mora da prođe**

Run: `npx vitest run src/lib/ai/client.test.ts`
Expected: PASS (3 testa).

- [ ] **Step 6: Kapije + commit**

```bash
npx tsc --noEmit && npx eslint . && npx vitest run
git add src/lib/ai/client.ts src/lib/ai/client.test.ts package.json pnpm-lock.yaml
git commit -m "feat(ai): generic Anthropic structured-output wrapper (strict tool use, timeout)"
```

---

### Task 2: StructuredBrief Zod šema + tool JSON schema (features/briefs, TDD)

**Files:**

- Create: `src/features/briefs/structured-brief-schema.ts`
- Test: `src/features/briefs/structured-brief-schema.test.ts`

**Interfaces:**

- Consumes: `StructuredBrief` (`@/features/briefs/schema`), `zod`
- Produces:
  - `structuredBriefSchema` (Zod) — validira AI izlaz; `z.infer` mora biti `StructuredBrief`
  - `STRUCTURED_BRIEF_TOOL` — `{ name, description, inputSchema }` (JSON schema za strict tool)

- [ ] **Step 1: Napiši padajuće testove**

Kreiraj `src/features/briefs/structured-brief-schema.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import {
  STRUCTURED_BRIEF_TOOL,
  structuredBriefSchema,
} from "@/features/briefs/structured-brief-schema";

const valid = {
  scope: "Redizajn sajta",
  deliverables: ["Logo", "Header"],
  deadline: "kraj avgusta",
  budget: null,
  openQuestions: ["Koji CMS?"],
  sizeEstimate: "M",
};

describe("structuredBriefSchema", () => {
  it("prihvata validan StructuredBrief oblik", () => {
    expect(structuredBriefSchema.safeParse(valid).success).toBe(true);
  });

  it("odbija nedostajuće polje", () => {
    const { scope: _omit, ...rest } = valid;
    expect(structuredBriefSchema.safeParse(rest).success).toBe(false);
  });

  it("odbija pogrešan sizeEstimate", () => {
    expect(
      structuredBriefSchema.safeParse({ ...valid, sizeEstimate: "XL" }).success,
    ).toBe(false);
  });

  it("prihvata null za deadline/budget", () => {
    const out = structuredBriefSchema.safeParse({
      ...valid,
      deadline: null,
      budget: null,
    });
    expect(out.success).toBe(true);
  });
});

describe("STRUCTURED_BRIEF_TOOL", () => {
  it("JSON schema ima additionalProperties:false i sva polja u required (strict)", () => {
    const s = STRUCTURED_BRIEF_TOOL.inputSchema as {
      additionalProperties: boolean;
      required: string[];
    };
    expect(s.additionalProperties).toBe(false);
    expect(s.required).toEqual([
      "scope",
      "deliverables",
      "deadline",
      "budget",
      "openQuestions",
      "sizeEstimate",
    ]);
  });
});
```

- [ ] **Step 2: Pokreni — mora da padne**

Run: `npx vitest run src/features/briefs/structured-brief-schema.test.ts`
Expected: FAIL — modul ne postoji.

- [ ] **Step 3: Implementiraj**

Kreiraj `src/features/briefs/structured-brief-schema.ts`:

```ts
import { z } from "zod";
import type { StructuredBrief } from "@/features/briefs/schema";

/** Zod validacija AI izlaza; mora odgovarati `StructuredBrief` tipu. */
export const structuredBriefSchema = z.object({
  scope: z.string(),
  deliverables: z.array(z.string()),
  deadline: z.string().nullable(),
  budget: z.string().nullable(),
  openQuestions: z.array(z.string()),
  sizeEstimate: z.enum(["S", "M", "L"]),
});

// Compile-time provera da Zod oblik === StructuredBrief (bez runtime efekta).
type _Check =
  z.infer<typeof structuredBriefSchema> extends StructuredBrief
    ? StructuredBrief extends z.infer<typeof structuredBriefSchema>
      ? true
      : never
    : never;
const _assert: _Check = true;
void _assert;

/**
 * Strict tool za structured output. `additionalProperties:false` + sva polja u
 * `required` su uslov za `strict: true`. Nullable polja preko type unije.
 */
export const STRUCTURED_BRIEF_TOOL = {
  name: "zabelezi_strukturiran_brief",
  description:
    "Zabeleži strukturiran brief izveden iz sirovog zahteva klijenta.",
  inputSchema: {
    type: "object",
    additionalProperties: false,
    properties: {
      scope: { type: "string", description: "Kratak opis obima posla." },
      deliverables: {
        type: "array",
        items: { type: "string" },
        description: "Konkretne stavke koje treba isporučiti.",
      },
      deadline: { type: ["string", "null"], description: "Rok ili null." },
      budget: { type: ["string", "null"], description: "Budžet ili null." },
      openQuestions: {
        type: "array",
        items: { type: "string" },
        description: "Pitanja za klijenta pre početka.",
      },
      sizeEstimate: {
        type: "string",
        enum: ["S", "M", "L"],
        description: "Gruba procena veličine posla.",
      },
    },
    required: [
      "scope",
      "deliverables",
      "deadline",
      "budget",
      "openQuestions",
      "sizeEstimate",
    ],
  } satisfies Record<string, unknown>,
} as const;
```

- [ ] **Step 4: Pokreni — mora da prođe**

Run: `npx vitest run src/features/briefs/structured-brief-schema.test.ts`
Expected: PASS (6 testova).

- [ ] **Step 5: Kapije + commit**

```bash
npx tsc --noEmit && npx eslint src/features/briefs/structured-brief-schema.ts src/features/briefs/structured-brief-schema.test.ts
git add src/features/briefs/structured-brief-schema.ts src/features/briefs/structured-brief-schema.test.ts
git commit -m "feat(briefs): StructuredBrief Zod schema + strict tool schema"
```

---

### Task 3: `structureBrief` live grana + fallback (features/briefs)

**Files:**

- Modify: `src/features/briefs/structure-brief.ts`
- Test: `src/features/briefs/structure-brief.test.ts` (dopuni postojeći)

**Interfaces:**

- Consumes: `runStructuredCompletion` (`@/lib/ai/client`), `structuredBriefSchema` + `STRUCTURED_BRIEF_TOOL` (Task 2), `stubStructuredBrief`, `aiMode`
- Produces: `structureBrief` live grana (bez promene potpisa)

- [ ] **Step 1: Dopuni testove (mock lib/ai/client)**

U `src/features/briefs/structure-brief.test.ts` dodaj (zadrži postojeće stub testove; dodaj mock i live testove). Na vrh fajla:

```ts
import { afterEach, vi } from "vitest";
import { stubStructuredBrief } from "@/features/briefs/stub-structured-brief";

vi.mock("@/lib/ai/client", () => ({ runStructuredCompletion: vi.fn() }));
import { runStructuredCompletion } from "@/lib/ai/client";
const runMock = vi.mocked(runStructuredCompletion);
```

Dodaj novi describe blok:

```ts
describe("structureBrief live grana", () => {
  const original = process.env.AI_MODE;
  const input = { clientName: "Ana", rawRequest: "Treba mi sajt." };

  afterEach(() => {
    if (original === undefined) delete process.env.AI_MODE;
    else process.env.AI_MODE = original;
    runMock.mockReset();
  });

  it("vraća validiran AI izlaz kad je uspešan", async () => {
    process.env.AI_MODE = "live";
    const ai = {
      scope: "Sajt",
      deliverables: ["Dizajn"],
      deadline: null,
      budget: null,
      openQuestions: [],
      sizeEstimate: "M",
    };
    runMock.mockResolvedValue(ai);
    await expect(structureBrief(input)).resolves.toEqual(ai);
  });

  it("fallback na stub kad AI poziv baci", async () => {
    process.env.AI_MODE = "live";
    runMock.mockRejectedValue(new Error("timeout"));
    await expect(structureBrief(input)).resolves.toEqual(
      stubStructuredBrief(input),
    );
  });

  it("fallback na stub kad je AI izlaz malformed", async () => {
    process.env.AI_MODE = "live";
    runMock.mockResolvedValue({ scope: "nema ostalo" });
    await expect(structureBrief(input)).resolves.toEqual(
      stubStructuredBrief(input),
    );
  });
});
```

- [ ] **Step 2: Pokreni — novi testovi padaju**

Run: `npx vitest run src/features/briefs/structure-brief.test.ts`
Expected: FAIL — live grana i dalje baca „nije implementiran".

- [ ] **Step 3: Implementiraj live granu**

U `src/features/briefs/structure-brief.ts` zameni telo (zadrži stub granu). Novi sadržaj:

```ts
import { aiMode } from "@/lib/ai/mode";
import { runStructuredCompletion } from "@/lib/ai/client";
import { stubStructuredBrief } from "@/features/briefs/stub-structured-brief";
import {
  STRUCTURED_BRIEF_TOOL,
  structuredBriefSchema,
} from "@/features/briefs/structured-brief-schema";
import type {
  StructureBriefInput,
  StructuredBrief,
} from "@/features/briefs/schema";

const MODEL = "claude-sonnet-5"; // SPEC F2: Sonnet
const TIMEOUT_MS = 15000;

function buildPrompt(input: StructureBriefInput): string {
  const parts = [
    `Klijent: ${input.clientName}`,
    `Zahtev:\n${input.rawRequest}`,
  ];
  if (input.deadline) parts.push(`Navedeni rok: ${input.deadline}`);
  if (input.budget) parts.push(`Navedeni budžet: ${input.budget}`);
  parts.push(
    "Izvedi uredan, strukturiran brief. Ako rok ili budžet nedostaju, dodaj ih u otvorena pitanja.",
  );
  return parts.join("\n\n");
}

/**
 * Jedini ulaz za F2 strukturiranje. Stub mod (default) → deterministički stub,
 * nula poziva. Live mod → Claude (Sonnet) strict tool use; na BILO koji neuspeh
 * (timeout/API/nema tool_use/malformed) → fallback na stub. Nikad ne baca.
 */
export async function structureBrief(
  input: StructureBriefInput,
): Promise<StructuredBrief> {
  if (aiMode() === "stub") {
    return stubStructuredBrief(input);
  }
  try {
    const raw = await runStructuredCompletion({
      system:
        "Ti si asistent koji pretvara haotične zahteve klijenata u uredne briefove za frilensere.",
      userPrompt: buildPrompt(input),
      tool: STRUCTURED_BRIEF_TOOL,
      model: MODEL,
      timeoutMs: TIMEOUT_MS,
    });
    return structuredBriefSchema.parse(raw);
  } catch {
    return stubStructuredBrief(input);
  }
}
```

- [ ] **Step 4: Pokreni — svi prolaze**

Run: `npx vitest run src/features/briefs/structure-brief.test.ts`
Expected: PASS (postojeći stub + 3 nova live testa).

- [ ] **Step 5: Kapije + commit**

```bash
npx tsc --noEmit && npx eslint . && npx vitest run
git add src/features/briefs/structure-brief.ts src/features/briefs/structure-brief.test.ts
git commit -m "feat(briefs): live structureBrief via Claude Sonnet + stub fallback"
```

---

### Task 4: `updateBriefStructured` mutacija (features/briefs/queries.ts)

**Files:**

- Modify: `src/features/briefs/queries.ts`
- Test: `src/features/briefs/queries.integration.test.ts` (dopuni)

**Interfaces:**

- Consumes: `getDb`, `briefs`, `StructuredBrief`, postojeći `UUID_RE` guard obrazac
- Produces: `updateBriefStructured(briefId: string, orgId: string, structured: StructuredBrief): Promise<boolean>`

- [ ] **Step 1: Dopuni integracioni test**

U `src/features/briefs/queries.integration.test.ts` dodaj import `updateBriefStructured` (uz postojeće) i novi `it` u postojeći describe blok (koristi postojeće `briefId`/`orgAId`/`orgBId` iz beforeAll):

```ts
it("updateBriefStructured menja vlasniku, odbija tuđi i nevalidan UUID", async () => {
  const s = {
    scope: "Novo",
    deliverables: ["X"],
    deadline: null,
    budget: null,
    openQuestions: [],
    sizeEstimate: "S" as const,
  };
  expect(await updateBriefStructured(briefId, orgBId, s)).toBe(false);
  expect(await updateBriefStructured("bad-uuid", orgAId, s)).toBe(false);
  expect(await updateBriefStructured(briefId, orgAId, s)).toBe(true);
  const b = await getBriefForOrg(briefId, orgAId);
  expect(b?.structured?.scope).toBe("Novo");
});
```

- [ ] **Step 2: Pokreni — pada**

Run: `npx vitest run src/features/briefs/queries.integration.test.ts`
Expected: FAIL — `updateBriefStructured` ne postoji.

- [ ] **Step 3: Implementiraj**

U `src/features/briefs/queries.ts` dodaj (isti obrazac kao `updateBriefStatus`, sa UUID guardom):

```ts
/** Upisuje AI strukturu; vraća true ako je red vlasnika ažuriran. */
export async function updateBriefStructured(
  briefId: string,
  orgId: string,
  structured: StructuredBrief,
): Promise<boolean> {
  if (!UUID_RE.test(briefId)) return false;
  const updated = await getDb()
    .update(briefs)
    .set({ structured, updatedAt: new Date() })
    .where(and(eq(briefs.id, briefId), eq(briefs.orgId, orgId)))
    .returning({ id: briefs.id });
  return updated.length > 0;
}
```

Napomena: `StructuredBrief` je već importovan u queries.ts (preko `Brief`/schema). Ako nije direktno importovan, dodaj `import type { StructuredBrief } from "@/features/briefs/schema";`.

- [ ] **Step 4: Pokreni — prolazi**

Run: `npx vitest run src/features/briefs/queries.integration.test.ts`
Expected: PASS.

- [ ] **Step 5: Kapije + commit**

```bash
npx tsc --noEmit && npx eslint . && npx vitest run
git add src/features/briefs/queries.ts src/features/briefs/queries.integration.test.ts
git commit -m "feat(briefs): updateBriefStructured mutation (org-scoped)"
```

---

### Task 5: Dugme „Strukturiraj ponovo" + akcija (/dashboard/[id])

**Files:**

- Modify: `src/app/(app)/dashboard/[id]/actions.ts`
- Modify: `src/app/(app)/dashboard/[id]/page.tsx`

**Interfaces:**

- Consumes: `getBriefForOrg`, `updateBriefStructured` (Task 4), `structureBrief` (Task 3), postojeći `requireOrg`
- Produces: server akcija `restructureBriefAction(briefId)`; dugme na detalju

- [ ] **Step 1: Dodaj server akciju**

U `src/app/(app)/dashboard/[id]/actions.ts` dodaj importe i akciju:

```ts
import {
  getBriefForOrg,
  updateBriefStructured,
} from "@/features/briefs/queries";
import { structureBrief } from "@/features/briefs/structure-brief";
```

```ts
export async function restructureBriefAction(briefId: string) {
  const org = await requireOrg();
  const brief = await getBriefForOrg(briefId, org.id);
  if (!brief) return; // tuđi/nepostojeći — ne radi ništa
  const structured = await structureBrief({
    clientName: brief.clientName,
    rawRequest: brief.rawRequest,
    deadline: null,
    budget: null,
  });
  await updateBriefStructured(briefId, org.id, structured);
  revalidatePath(`/dashboard/${briefId}`);
  revalidatePath("/dashboard");
}
```

(`requireOrg`, `revalidatePath` već postoje u fajlu. Ako `getBriefForOrg`/`updateBriefStructured` već nisu importovani, spoji u postojeći `@/features/briefs/queries` import.)

- [ ] **Step 2: Dodaj dugme na detalj**

U `src/app/(app)/dashboard/[id]/page.tsx`, u blok „Akcije" (pored status forme i arhiva dugmeta), dodaj import i formu:

```tsx
import {
  restructureBriefAction,
  toggleArchiveAction,
  updateStatusAction,
} from "./actions";
```

```tsx
<form action={restructureBriefAction.bind(null, brief.id)}>
  <Button type="submit" variant="outline">
    Strukturiraj ponovo
  </Button>
</form>
```

- [ ] **Step 3: Kapije (tipovi + build)**

Run: `npx tsc --noEmit && npx eslint . && npx next build`
Expected: bez grešaka; build prolazi.

- [ ] **Step 4: Ručna provera (dev, opciono lokalno)**

`pnpm dev`, uloguj se, otvori brief, klikni „Strukturiraj ponovo" → u stub modu struktura se osveži (isti stub); sa `AI_MODE=live` + ključem daje pravu AI strukturu; tuđi brief se ne dira.

- [ ] **Step 5: Commit**

```bash
git add "src/app/(app)/dashboard/[id]"
git commit -m "feat(app): 'restructure' button triggers structureBrief (org-authorized)"
```

---

## Van opsega (napomene, ne taskovi)

- AI predlog odgovora klijentu (Pro) → ink. 5 (uz gating).
- Pravi `ANTHROPIC_API_KEY` / deploy / Loom snimanje → connect faza. Default `AI_MODE=stub` → nula tokena; live je opt-in.

## Self-Review

- **Spec coverage:** generičan wrapper (lib/ai) → T1; StructuredBrief Zod + tool schema → T2; live grana + fallback → T3; `updateBriefStructured` → T4; dugme „Strukturiraj ponovo" + akcija → T5. AI predlog odgovora svesno odložen. ✓
- **Placeholder scan:** svaki korak ima konkretan kod/komandu; nema TBD/TODO. ✓
- **Type consistency:** `runStructuredCompletion` potpis (T1) korišćen u T3; `STRUCTURED_BRIEF_TOOL`/`structuredBriefSchema` (T2) u T3; `structureBrief` potpis nepromenjen; `updateBriefStructured(briefId, orgId, structured)` (T4) u T5; `StructuredBrief` oblik dosledan (schema.ts ↔ Zod ↔ JSON schema, compile-time `_Check` u T2). ✓
- **Bezbednost/robusnost:** fallback pokriva sve neuspehe (T3 try/catch); `updateBriefStructured` autorizacija u SQL WHERE + UUID guard (T4); `restructureBriefAction` org iz sesije, `getBriefForOrg` autorizacija (T5). Default stub → nula tokena; svi testovi mock-uju SDK (nula pravih poziva u CI). ✓
- **Granice:** `lib/ai/client.ts` ne uvozi features/ (generičan); prompt/schema/fallback u features/briefs. ✓
- **Model:** `claude-sonnet-5` (SPEC F2 eksplicitno), ne Opus default. ✓
