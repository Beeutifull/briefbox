# Inkrement 3 — javni intake `/b/[slug]` — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Klijent bez naloga otvara `/b/[slug]`, šalje zahtev; brief se čuva u org-u tog studija, odmah strukturira (stub, nula tokena), i pojavljuje u dashboardu. Gasi se 404 na dashboard share link-u.

**Architecture:** Javna ruta van `(app)` grupe (nasleđuje samo root layout, bez auth). `getOrgBySlug` (lib) mapira slug→org na serveru; domenska logika prijema u `features/intake` (Zod validacija + honeypot + `createIntakeBrief` koji zove `structureBrief`); tanki `"use server"` omotač + client forma.

**Tech Stack:** Next.js 16.2.10 App Router, TypeScript strict, Drizzle+PG, Zod, Vitest. Bez novih zavisnosti.

## Global Constraints

- TypeScript strict, **nula `any`** (i nula nesigurnog `as`). `noUncheckedIndexedAccess` uključen.
- Granice: `lib/` NE importuje `features/`. `features/intake` sme `features/briefs` i `lib/`.
- Org se NIKAD ne uzima sa klijenta — izvodi se iz `slug`-a na serveru preko `getOrgBySlug`.
- Honeypot popunjen → **tiho vrati uspeh bez kreiranja** (ne odaj botu). Rate-limit se izostavlja u ovom inkrementu — `// TODO(connect): Upstash` na mestu poziva.
- `structureBrief` je async; poziva se pri kreiranju (AI_MODE=stub → nula tokena).
- Komentari/tekst na srpskom (uz dijakritike: č, ć, ž, š, đ).
- Next 16: dinamički params su Promise (`params: Promise<{ slug: string }>`, `await params`). `/b/[slug]` je van `(app)` grupe → bez auth layout-a.
- Kapije posle svakog taska: `pnpm tsc --noEmit` (ili `npx tsc --noEmit`), `pnpm exec eslint .`, `pnpm test`. Repo koristi **pnpm** (ne npm).
- Integracioni testovi (skipIf `!DATABASE_URL`) rade lokalno protiv Docker `briefbox-test-pg`; CI ih preskače.

---

### Task 1: `getOrgBySlug` (lib/org) + integracioni test

**Files:**

- Modify: `src/lib/org.ts`
- Create: `src/lib/org.integration.test.ts`

**Interfaces:**

- Consumes: `getDb` (`@/lib/db`), `orgs` (`@/lib/db/schema`)
- Produces: `getOrgBySlug(slug: string): Promise<{ id: string; name: string; slug: string } | null>`

- [ ] **Step 1: Napiši padajući integracioni test**

Kreiraj `src/lib/org.integration.test.ts`:

```ts
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { orgs } from "@/lib/db/schema";
import { getOrgBySlug } from "@/lib/org";

describe.skipIf(!process.env.DATABASE_URL)("getOrgBySlug (integration)", () => {
  const db = getDb();
  const slug = "orgslug-itest-" + process.pid;
  let orgId = "";

  beforeAll(async () => {
    const [o] = await db
      .insert(orgs)
      .values({ name: "Slug Test", slug })
      .returning({ id: orgs.id });
    if (!o) throw new Error("seed org failed");
    orgId = o.id;
  });

  afterAll(async () => {
    await db.delete(orgs).where(eq(orgs.id, orgId));
  });

  it("vraća org po slug-u", async () => {
    const o = await getOrgBySlug(slug);
    expect(o?.id).toBe(orgId);
    expect(o?.name).toBe("Slug Test");
  });

  it("vraća null za nepostojeći slug", async () => {
    expect(await getOrgBySlug("nema-ovaj-slug-xyz")).toBeNull();
  });
});
```

- [ ] **Step 2: Pokreni — mora da padne (ne skip)**

Run: `npx vitest run src/lib/org.integration.test.ts`
Expected: FAIL — `getOrgBySlug` ne postoji. Ako testovi SKIP: DATABASE_URL nije učitan — proveri `.env.local` + da je `briefbox-test-pg` pokrenut.

- [ ] **Step 3: Implementiraj**

U `src/lib/org.ts`, dodaj (pored `getOrgForUser`, isti stil):

```ts
/** Org po javnom slug-u (za /b/[slug]); null ako ne postoji. */
export async function getOrgBySlug(
  slug: string,
): Promise<{ id: string; name: string; slug: string } | null> {
  const rows = await getDb()
    .select({ id: orgs.id, name: orgs.name, slug: orgs.slug })
    .from(orgs)
    .where(eq(orgs.slug, slug))
    .limit(1);
  return rows[0] ?? null;
}
```

(`eq`, `getDb`, `orgs` su već importovani u fajlu.)

- [ ] **Step 4: Pokreni — mora da prođe**

Run: `npx vitest run src/lib/org.integration.test.ts`
Expected: PASS (2 testa).

- [ ] **Step 5: Kapije + commit**

```bash
npx tsc --noEmit && npx eslint src/lib/org.ts src/lib/org.integration.test.ts
git add src/lib/org.ts src/lib/org.integration.test.ts
git commit -m "feat(lib): getOrgBySlug for public intake route"
```

---

### Task 2: Intake Zod šema + honeypot (features/intake, čisto, TDD)

**Files:**

- Create: `src/features/intake/schema.ts`
- Test: `src/features/intake/schema.test.ts`

**Interfaces:**

- Consumes: `zod`
- Produces:
  - `type IntakeInput = { clientName: string; clientEmail: string; rawRequest: string; deadline: string | null; budget: string | null }`
  - `const intakeSchema` (Zod) — parsira 5 polja; opcioni prazni → `null`
  - `function honeypotTripped(company: FormDataEntryValue | null): boolean`

- [ ] **Step 1: Napiši padajuće testove**

Kreiraj `src/features/intake/schema.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { honeypotTripped, intakeSchema } from "@/features/intake/schema";

const valid = {
  clientName: "Ana Petrović",
  clientEmail: "ana@primer.rs",
  rawRequest: "Treba mi novi sajt.",
  deadline: "",
  budget: "",
};

describe("intakeSchema", () => {
  it("prihvata validan ulaz i normalizuje prazne opcione u null", () => {
    const r = intakeSchema.safeParse(valid);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.deadline).toBeNull();
      expect(r.data.budget).toBeNull();
    }
  });

  it("odbija prazno ime i prazan opis", () => {
    expect(intakeSchema.safeParse({ ...valid, clientName: "  " }).success).toBe(
      false,
    );
    expect(intakeSchema.safeParse({ ...valid, rawRequest: "" }).success).toBe(
      false,
    );
  });

  it("odbija nevalidan email", () => {
    expect(
      intakeSchema.safeParse({ ...valid, clientEmail: "nije-email" }).success,
    ).toBe(false);
  });

  it("zadržava neprazne opcione vrednosti", () => {
    const r = intakeSchema.safeParse({
      ...valid,
      deadline: "kraj avgusta",
      budget: "2000 EUR",
    });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.deadline).toBe("kraj avgusta");
      expect(r.data.budget).toBe("2000 EUR");
    }
  });
});

describe("honeypotTripped", () => {
  it("prazno / null nije okinut", () => {
    expect(honeypotTripped("")).toBe(false);
    expect(honeypotTripped(null)).toBe(false);
    expect(honeypotTripped("   ")).toBe(false);
  });
  it("neprazna vrednost je okinuta (bot)", () => {
    expect(honeypotTripped("Acme Inc")).toBe(true);
  });
});
```

- [ ] **Step 2: Pokreni — mora da padne**

Run: `npx vitest run src/features/intake/schema.test.ts`
Expected: FAIL — modul ne postoji.

- [ ] **Step 3: Implementiraj**

Kreiraj `src/features/intake/schema.ts`:

```ts
import { z } from "zod";

// Prazan opcioni string → null (normalizacija pre upisa).
const optionalText = z
  .string()
  .max(200)
  .optional()
  .transform((v) => {
    const t = (v ?? "").trim();
    return t.length > 0 ? t : null;
  });

/** Validacija javnog intake formulara (bez honeypot polja). */
export const intakeSchema = z.object({
  clientName: z.string().trim().min(1).max(120),
  clientEmail: z.string().trim().email().max(200),
  rawRequest: z.string().trim().min(1).max(5000),
  deadline: optionalText,
  budget: optionalText,
});

export type IntakeInput = z.infer<typeof intakeSchema>;

/** Honeypot: neprazno skriveno polje = bot. */
export function honeypotTripped(company: FormDataEntryValue | null): boolean {
  return typeof company === "string" && company.trim().length > 0;
}
```

- [ ] **Step 4: Pokreni — mora da prođe**

Run: `npx vitest run src/features/intake/schema.test.ts`
Expected: PASS (6 testova).

- [ ] **Step 5: Kapije + commit**

```bash
npx tsc --noEmit && npx eslint src/features/intake/schema.ts src/features/intake/schema.test.ts
git add src/features/intake/schema.ts src/features/intake/schema.test.ts
git commit -m "feat(intake): Zod schema + honeypot helper (pure)"
```

---

### Task 3: `createIntakeBrief` (features/intake) + integracioni test

**Files:**

- Create: `src/features/intake/create-intake-brief.ts`
- Create: `src/features/intake/create-intake-brief.integration.test.ts`

**Interfaces:**

- Consumes: `getOrgBySlug` (Task 1), `IntakeInput` (Task 2), `structureBrief` (`@/features/briefs/structure-brief`), `briefs` (`@/features/briefs/schema`), `getDb`
- Produces: `createIntakeBrief(slug: string, input: IntakeInput): Promise<boolean>` — `true` ako je brief kreiran; `false` ako slug ne postoji

- [ ] **Step 1: Napiši padajući integracioni test**

Kreiraj `src/features/intake/create-intake-brief.integration.test.ts`:

```ts
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { orgs } from "@/lib/db/schema";
import { briefs } from "@/features/briefs/schema";
import { createIntakeBrief } from "@/features/intake/create-intake-brief";
import type { IntakeInput } from "@/features/intake/schema";

describe.skipIf(!process.env.DATABASE_URL)(
  "createIntakeBrief (integration)",
  () => {
    const db = getDb();
    const slug = "intake-itest-" + process.pid;
    let orgId = "";

    const input: IntakeInput = {
      clientName: "Marko",
      clientEmail: "marko@primer.rs",
      rawRequest: "- Logo\n- Vizit karta",
      deadline: "kraj avgusta",
      budget: null,
    };

    beforeAll(async () => {
      const [o] = await db
        .insert(orgs)
        .values({ name: "Intake Test", slug })
        .returning({ id: orgs.id });
      if (!o) throw new Error("seed org failed");
      orgId = o.id;
    });

    afterAll(async () => {
      await db.delete(orgs).where(eq(orgs.id, orgId));
    });

    it("kreira strukturiran brief za postojeći slug", async () => {
      expect(await createIntakeBrief(slug, input)).toBe(true);
      const [b] = await db
        .select()
        .from(briefs)
        .where(eq(briefs.orgId, orgId))
        .orderBy(desc(briefs.createdAt))
        .limit(1);
      expect(b?.clientName).toBe("Marko");
      expect(b?.status).toBe("new");
      expect(b?.structured).not.toBeNull();
      expect(b?.structured?.deliverables.length).toBeGreaterThan(0);
    });

    it("vraća false za nepostojeći slug (ništa ne kreira)", async () => {
      expect(await createIntakeBrief("nema-slug-xyz", input)).toBe(false);
    });
  },
);
```

- [ ] **Step 2: Pokreni — mora da padne**

Run: `npx vitest run src/features/intake/create-intake-brief.integration.test.ts`
Expected: FAIL — modul ne postoji.

- [ ] **Step 3: Implementiraj**

Kreiraj `src/features/intake/create-intake-brief.ts`:

```ts
import { getDb } from "@/lib/db";
import { getOrgBySlug } from "@/lib/org";
import { briefs } from "@/features/briefs/schema";
import { structureBrief } from "@/features/briefs/structure-brief";
import type { IntakeInput } from "@/features/intake/schema";

/**
 * Prima javni zahtev: veže brief za org (po slug-u), odmah ga strukturira
 * (AI_MODE=stub → nula tokena). Vraća false ako slug ne postoji.
 */
export async function createIntakeBrief(
  slug: string,
  input: IntakeInput,
): Promise<boolean> {
  const org = await getOrgBySlug(slug);
  if (!org) return false;

  const structured = await structureBrief({
    clientName: input.clientName,
    rawRequest: input.rawRequest,
    deadline: input.deadline,
    budget: input.budget,
  });

  await getDb().insert(briefs).values({
    orgId: org.id,
    status: "new",
    clientName: input.clientName,
    clientEmail: input.clientEmail,
    rawRequest: input.rawRequest,
    structured,
  });
  return true;
}
```

- [ ] **Step 4: Pokreni — mora da prođe**

Run: `npx vitest run src/features/intake/create-intake-brief.integration.test.ts`
Expected: PASS (2 testa).

- [ ] **Step 5: Kapije + commit**

```bash
npx tsc --noEmit && npx eslint . && npx vitest run
git add src/features/intake/create-intake-brief.ts src/features/intake/create-intake-brief.integration.test.ts
git commit -m "feat(intake): createIntakeBrief (org by slug + stub structure)"
```

---

### Task 4: Ruta `/b/[slug]` — page + forma + server action

**Files:**

- Create: `src/app/b/[slug]/actions.ts`
- Create: `src/app/b/[slug]/intake-form.tsx`
- Create: `src/app/b/[slug]/page.tsx`

**Interfaces:**

- Consumes: `getOrgBySlug` (Task 1), `intakeSchema`/`honeypotTripped` (Task 2), `createIntakeBrief` (Task 3)
- Produces: javna ruta `/b/[slug]`; server akcija `submitIntakeAction`

- [ ] **Step 1: Server akcija**

Kreiraj `src/app/b/[slug]/actions.ts`:

```ts
"use server";

import { honeypotTripped, intakeSchema } from "@/features/intake/schema";
import { createIntakeBrief } from "@/features/intake/create-intake-brief";

export type IntakeState = { error: string } | { success: true } | null;

export async function submitIntakeAction(
  slug: string,
  _prev: IntakeState,
  formData: FormData,
): Promise<IntakeState> {
  // TODO(connect): Upstash rate limit po IP/slug pre obrade.

  // Honeypot: tiho "uspeh", bez kreiranja (ne odaj botu).
  if (honeypotTripped(formData.get("company"))) {
    return { success: true };
  }

  const parsed = intakeSchema.safeParse({
    clientName: formData.get("clientName"),
    clientEmail: formData.get("clientEmail"),
    rawRequest: formData.get("rawRequest"),
    deadline: formData.get("deadline"),
    budget: formData.get("budget"),
  });
  if (!parsed.success) {
    return { error: "Proveri polja: ime, ispravan email i opis su obavezni." };
  }

  const created = await createIntakeBrief(slug, parsed.data);
  if (!created) {
    return { error: "Ovaj link ne postoji." };
  }
  return { success: true };
}
```

- [ ] **Step 2: Client forma**

Kreiraj `src/app/b/[slug]/intake-form.tsx`:

```tsx
"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { submitIntakeAction, type IntakeState } from "./actions";

export function IntakeForm({ slug }: { slug: string }) {
  const action = submitIntakeAction.bind(null, slug);
  const [state, formAction, pending] = useActionState<IntakeState, FormData>(
    action,
    null,
  );

  if (state && "success" in state) {
    return (
      <div className="mt-6 rounded-lg border p-6 text-center">
        <p className="font-medium">Hvala — primili smo tvoj zahtev.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Javićemo se uskoro.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="mt-6 space-y-3">
      <Input name="clientName" placeholder="Tvoje ime" autoComplete="name" />
      <Input
        name="clientEmail"
        type="email"
        placeholder="Email"
        autoComplete="email"
      />
      <textarea
        name="rawRequest"
        placeholder="Opiši posao: šta ti treba, obim, rok, budžet…"
        rows={6}
        className="w-full rounded-md border px-3 py-2 text-sm"
      />
      <Input name="deadline" placeholder="Rok (opciono)" />
      <Input name="budget" placeholder="Budžet (opciono)" />
      {/* Honeypot: skriveno od ljudi, botovi ga popunjavaju. */}
      <input
        name="company"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute left-[-9999px] h-0 w-0 opacity-0"
      />
      {state && "error" in state ? (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Šaljem…" : "Pošalji zahtev"}
      </Button>
    </form>
  );
}
```

- [ ] **Step 3: Page (server, javna, bez auth)**

Kreiraj `src/app/b/[slug]/page.tsx`:

```tsx
import { notFound } from "next/navigation";
import { getOrgBySlug } from "@/lib/org";
import { IntakeForm } from "./intake-form";

export const dynamic = "force-dynamic";

export default async function IntakePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const org = await getOrgBySlug(slug);
  if (!org) notFound();

  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-2xl font-semibold">{org.name}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Pošalji zahtev — javićemo se sa strukturiranim briefom.
      </p>
      <IntakeForm slug={slug} />
    </main>
  );
}
```

- [ ] **Step 4: Kapije (tipovi + build)**

Run: `npx tsc --noEmit && npx eslint . && npx next build`
Expected: bez grešaka; `/b/[slug]` se pojavljuje kao dinamička (`ƒ`) ruta.
Napomena (Next 16): ako build prijavi grešku oko `params`, proveri obrazac u `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/dynamic-routes.md`.

- [ ] **Step 5: Ručna provera (dev)**

Pokreni `pnpm dev`. Pokreni seed (`pnpm run seed`) ako treba demo org. Otvori `/b/demo-studio` → forma; pošalji validno → inline „Hvala"; brief se pojavi u dashboardu (uloguj se) sa strukturom. Otvori `/b/ne-postoji` → 404. Prazna obavezna polja → greška.

- [ ] **Step 6: Commit**

```bash
git add "src/app/b"
git commit -m "feat(app): public intake route /b/[slug] with form + submit action"
```

---

## Van opsega (napomene, ne taskovi)

- Rate limiting (Upstash) i email obaveštenje (Resend) → connect faza (`TODO(connect)` u actions.ts).
- AI **live** poziv → ink. 4 (stub već radi kroz `structureBrief`).

## Self-Review

- **Spec coverage:** `getOrgBySlug` → T1; Zod šema + honeypot → T2; kreiranje briefa + `structureBrief(stub)` → T3; ruta `/b/[slug]` + forma + akcija + inline potvrda + notFound + honeypot handling → T4. Rate-limit/email svesno izostavljeni (napomene). ✓
- **Placeholder scan:** svaki korak ima konkretan kod/komandu; `TODO(connect)` je namerni marker, ne rupa. ✓
- **Type consistency:** `IntakeInput` (T2, `z.infer`) korišćen u T3/T4; `getOrgBySlug` povratni oblik (T1) = kao `getOrgForUser`; `createIntakeBrief(slug, input): Promise<boolean>` (T3) korišćen u T4; `structureBrief` input polja (clientName/rawRequest/deadline/budget) usklađena sa `StructureBriefInput`; `IntakeState` tip deljen između actions.ts i intake-form.tsx (T4); `params: Promise<{slug}>` po Next 16. ✓
- **Bezbednost:** org iz slug-a na serveru (nikad klijent); honeypot → tihi uspeh; validacija Zod-om pre upisa. Rate-limit izostavljen — svesno, dokumentovano (jedina zaštita honeypot; connect faza dodaje pravi RL). ✓
- **Granice:** `getOrgBySlug` u lib/ (ne importuje features); `features/intake` importuje `features/briefs` + lib/ (dozvoljeno). ✓
