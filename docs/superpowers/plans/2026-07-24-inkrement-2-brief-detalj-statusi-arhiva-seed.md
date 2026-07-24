# Inkrement 2 — brief detalj / statusi / arhiva / seed — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Freelancer otvara pojedinačan brief (sirovo vs strukturirano), menja status, arhivira/vraća; dashboard lista vodi na detalj i razdvaja aktivne od arhiviranih; `npm run seed` puni kompletan demo nalog.

**Architecture:** Domenske query/mutacije sa autorizacijom u SQL WHERE (`features/briefs/queries.ts`); tanki `"use server"` omotači u ruti; detalj je server component (`/dashboard/[id]`); seed je Node skripta (tsx) koja koristi Better Auth + postojeće lib/ funkcije.

**Tech Stack:** Next.js 16.2.10 App Router, TypeScript strict, Drizzle 0.45 + Postgres, Better Auth 1.6.24, Vitest, tsx (nova devDep za seed).

## Global Constraints

- TypeScript strict, **nula `any`** — svaki tip eksplicitan. `noUncheckedIndexedAccess` je uključen.
- Granica repoa: `lib/` NE SME da importuje `features/`. `features/` sme `lib/`. Seed skripta (van `src/`) sme oboje.
- Autorizacija: org se izvodi iz sesije na serveru; svaki detalj-fetch i mutacija filtrira po `orgId` u SQL WHERE. Tuđi/nepostojeći brief → `notFound()` (detalj) ili neuspeh (mutacija). Nikad ne verovati klijentskom orgId.
- Status enum vrednosti ostaju engleski: `new` / `negotiating` / `accepted` / `rejected`. UI labele srpski: novo / pregovori / prihvaćeno / odbijeno.
- Komentari i domenski string-ovi na srpskom (uz dijakritike: č, ć, ž, š, đ).
- Next 16 dinamički params su Promise: `params: Promise<{ id: string }>`, `const { id } = await params`.
- Kapije posle svakog taska: `npx tsc --noEmit`, `npx eslint .`, `npx vitest run`.
- Migracije se generišu offline (`npm run db:generate`), ne ručno tuning.

---

### Task 1: Schema — `archivedAt` + migracija

**Files:**

- Modify: `src/features/briefs/schema.ts`
- Create (generated): `drizzle/0002_*.sql`

**Interfaces:**

- Produces: kolona `briefs.archivedAt` (`timestamp`, nullable) — `null` = aktivan.

- [ ] **Step 1: Dodaj kolonu u schema.ts**

U `src/features/briefs/schema.ts`, u `briefs` tabelu, odmah ispod `structured` polja dodaj:

```ts
    // null = aktivan; postavljanje = arhiviran. Nezavisno od `status`.
    archivedAt: timestamp("archived_at"),
```

(`timestamp` je već importovan u fajlu.)

- [ ] **Step 2: Generiši migraciju**

Run: `npm run db:generate`
Expected: nastaje `drizzle/0002_*.sql` sa `ALTER TABLE "briefs" ADD COLUMN "archived_at" timestamp;`

- [ ] **Step 3: Verifikuj tip i migraciju**

Run: `npx tsc --noEmit && ls drizzle/*.sql`
Expected: bez grešaka; novi 0002 fajl postoji i sadrži `archived_at`.

- [ ] **Step 4: Commit**

```bash
git add src/features/briefs/schema.ts drizzle/
git commit -m "feat(briefs): archivedAt column + migration"
```

---

### Task 2: Status srpske labele (čista funkcija, TDD)

**Files:**

- Create: `src/features/briefs/status.ts`
- Test: `src/features/briefs/status.test.ts`

**Interfaces:**

- Consumes: `briefStatus` enum iz `@/features/briefs/schema`
- Produces:
  - `type BriefStatus = "new" | "negotiating" | "accepted" | "rejected"`
  - `const BRIEF_STATUSES: readonly BriefStatus[]`
  - `function statusLabel(status: BriefStatus): string` (srpska labela)

- [ ] **Step 1: Napiši padajuće testove**

Kreiraj `src/features/briefs/status.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { BRIEF_STATUSES, statusLabel } from "@/features/briefs/status";

describe("brief status labele", () => {
  it("mapira sve statuse na srpske labele", () => {
    expect(statusLabel("new")).toBe("Novo");
    expect(statusLabel("negotiating")).toBe("Pregovori");
    expect(statusLabel("accepted")).toBe("Prihvaćeno");
    expect(statusLabel("rejected")).toBe("Odbijeno");
  });

  it("BRIEF_STATUSES sadrži sva 4 statusa bez duplikata", () => {
    expect(BRIEF_STATUSES).toEqual([
      "new",
      "negotiating",
      "accepted",
      "rejected",
    ]);
  });
});
```

- [ ] **Step 2: Pokreni — mora da padne**

Run: `npx vitest run src/features/briefs/status.test.ts`
Expected: FAIL — modul ne postoji.

- [ ] **Step 3: Implementiraj**

Kreiraj `src/features/briefs/status.ts`:

```ts
import type { briefStatus } from "@/features/briefs/schema";

/** Vrednosti moraju odgovarati `briefStatus` pgEnum-u iz schema.ts. */
export type BriefStatus = (typeof briefStatus.enumValues)[number];

// `as const satisfies` čuva tuple tip (za z.enum) I proverava u compile-time
// da su sve vrednosti validni BriefStatus (usklađenost sa enum-om).
export const BRIEF_STATUSES = [
  "new",
  "negotiating",
  "accepted",
  "rejected",
] as const satisfies readonly BriefStatus[];

const LABELS: Record<BriefStatus, string> = {
  new: "Novo",
  negotiating: "Pregovori",
  accepted: "Prihvaćeno",
  rejected: "Odbijeno",
};

/** Srpska labela za status; enum vrednost ostaje engleska u bazi. */
export function statusLabel(status: BriefStatus): string {
  return LABELS[status];
}
```

- [ ] **Step 4: Pokreni — mora da prođe**

Run: `npx vitest run src/features/briefs/status.test.ts`
Expected: PASS (2 testa).

- [ ] **Step 5: Kapije + commit**

```bash
npx tsc --noEmit && npx eslint src/features/briefs/status.ts src/features/briefs/status.test.ts
git add src/features/briefs/status.ts src/features/briefs/status.test.ts
git commit -m "feat(briefs): Serbian status labels (pure)"
```

---

### Task 3: Domenske query/mutacije + autorizacija (+ integracioni testovi)

**Files:**

- Create: `src/features/briefs/queries.ts`
- Create: `src/features/briefs/queries.integration.test.ts`
- Create: `vitest.setup.ts`
- Modify: `vitest.config.ts` (dodaj `setupFiles`)

**Interfaces:**

- Consumes: `getDb` (`@/lib/db`), `briefs` (`@/features/briefs/schema`), `BriefStatus` (`@/features/briefs/status`)
- Produces:
  - `type Brief = typeof briefs.$inferSelect`
  - `getBriefForOrg(briefId: string, orgId: string): Promise<Brief | null>`
  - `updateBriefStatus(briefId: string, orgId: string, status: BriefStatus): Promise<boolean>` — `true` ako je red ažuriran (vlasnik), `false` inače
  - `setBriefArchived(briefId: string, orgId: string, archived: boolean): Promise<boolean>`

- [ ] **Step 1: Dodaj env-loader setup za integracione testove**

Kreiraj `vitest.setup.ts`:

```ts
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

// Učitaj .env.local u process.env (za DB integracione testove). CI nema
// .env.local → DB testovi se preskaču preko `describe.skipIf(!DATABASE_URL)`.
const envPath = resolve(process.cwd(), ".env.local");
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
    }
  }
}
```

- [ ] **Step 2: Registruj setup u vitest.config.ts**

U `vitest.config.ts`, u `test` objektu dodaj `setupFiles`:

```ts
  test: {
    include: ["src/**/*.test.ts"],
    setupFiles: ["./vitest.setup.ts"],
    passWithNoTests: true,
  },
```

- [ ] **Step 3: Napiši padajuće integracione testove**

Kreiraj `src/features/briefs/queries.integration.test.ts`:

```ts
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { orgs } from "@/lib/db/schema";
import { briefs } from "@/features/briefs/schema";
import {
  getBriefForOrg,
  setBriefArchived,
  updateBriefStatus,
} from "@/features/briefs/queries";

// Radi samo kad je DATABASE_URL prisutan (lokalni briefbox-test-pg).
describe.skipIf(!process.env.DATABASE_URL)(
  "briefs queries (integration)",
  () => {
    const db = getDb();
    const suffix = "itest-" + process.pid;
    let orgAId = "";
    let orgBId = "";
    let briefId = "";

    beforeAll(async () => {
      const [a] = await db
        .insert(orgs)
        .values({ name: "A " + suffix, slug: "a-" + suffix })
        .returning({ id: orgs.id });
      const [b] = await db
        .insert(orgs)
        .values({ name: "B " + suffix, slug: "b-" + suffix })
        .returning({ id: orgs.id });
      if (!a || !b) throw new Error("seed orgs failed");
      orgAId = a.id;
      orgBId = b.id;
      const [brief] = await db
        .insert(briefs)
        .values({
          orgId: orgAId,
          clientName: "Test Klijent",
          clientEmail: "test@example.com",
          rawRequest: "Treba mi sajt.",
        })
        .returning({ id: briefs.id });
      if (!brief) throw new Error("seed brief failed");
      briefId = brief.id;
    });

    afterAll(async () => {
      await db.delete(orgs).where(inArray(orgs.id, [orgAId, orgBId]));
    });

    it("vraća brief vlasniku", async () => {
      const b = await getBriefForOrg(briefId, orgAId);
      expect(b?.id).toBe(briefId);
    });

    it("odbija tuđi org (autorizacija)", async () => {
      expect(await getBriefForOrg(briefId, orgBId)).toBeNull();
    });

    it("vraća null za nepostojeći brief", async () => {
      expect(
        await getBriefForOrg("00000000-0000-0000-0000-000000000000", orgAId),
      ).toBeNull();
    });

    it("updateBriefStatus menja status vlasniku, odbija tuđeg", async () => {
      expect(await updateBriefStatus(briefId, orgBId, "accepted")).toBe(false);
      expect(await updateBriefStatus(briefId, orgAId, "accepted")).toBe(true);
      const b = await getBriefForOrg(briefId, orgAId);
      expect(b?.status).toBe("accepted");
    });

    it("setBriefArchived postavlja i čisti archivedAt", async () => {
      expect(await setBriefArchived(briefId, orgAId, true)).toBe(true);
      expect(
        (await getBriefForOrg(briefId, orgAId))?.archivedAt,
      ).not.toBeNull();
      expect(await setBriefArchived(briefId, orgAId, false)).toBe(true);
      expect((await getBriefForOrg(briefId, orgAId))?.archivedAt).toBeNull();
    });
  },
);
```

- [ ] **Step 4: Pokreni — mora da padne**

Run: `npx vitest run src/features/briefs/queries.integration.test.ts`
Expected: FAIL — `@/features/briefs/queries` ne postoji (ili svi testovi FAIL). Ako se testovi PRESKOČE (skipped), znači DATABASE_URL nije učitan — proveri da `.env.local` postoji i sadrži `DATABASE_URL`, i da je Docker `briefbox-test-pg` pokrenut.

- [ ] **Step 5: Implementiraj queries.ts**

Kreiraj `src/features/briefs/queries.ts`:

```ts
import { and, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { briefs } from "@/features/briefs/schema";
import type { BriefStatus } from "@/features/briefs/status";

export type Brief = typeof briefs.$inferSelect;

/** Brief samo ako pripada datom org-u (autorizacija). Inače null. */
export async function getBriefForOrg(
  briefId: string,
  orgId: string,
): Promise<Brief | null> {
  const rows = await getDb()
    .select()
    .from(briefs)
    .where(and(eq(briefs.id, briefId), eq(briefs.orgId, orgId)))
    .limit(1);
  return rows[0] ?? null;
}

/** Menja status; vraća true ako je red vlasnika ažuriran, inače false. */
export async function updateBriefStatus(
  briefId: string,
  orgId: string,
  status: BriefStatus,
): Promise<boolean> {
  const updated = await getDb()
    .update(briefs)
    .set({ status, updatedAt: new Date() })
    .where(and(eq(briefs.id, briefId), eq(briefs.orgId, orgId)))
    .returning({ id: briefs.id });
  return updated.length > 0;
}

/** Arhivira (archived=true) ili vraća iz arhive; vraća true ako je ažuriran. */
export async function setBriefArchived(
  briefId: string,
  orgId: string,
  archived: boolean,
): Promise<boolean> {
  const updated = await getDb()
    .update(briefs)
    .set({ archivedAt: archived ? new Date() : null, updatedAt: new Date() })
    .where(and(eq(briefs.id, briefId), eq(briefs.orgId, orgId)))
    .returning({ id: briefs.id });
  return updated.length > 0;
}
```

- [ ] **Step 6: Pokreni — mora da prođe**

Run: `npx vitest run src/features/briefs/queries.integration.test.ts`
Expected: PASS (5 testova). Zahteva pokrenut `briefbox-test-pg` i primenjenu migraciju 0002.
Napomena: ako migracija 0002 nije primenjena na test bazu, pokreni `npm run db:migrate` prvo.

- [ ] **Step 7: Kapije + commit**

```bash
npx tsc --noEmit && npx eslint . && npx vitest run
git add src/features/briefs/queries.ts src/features/briefs/queries.integration.test.ts vitest.setup.ts vitest.config.ts
git commit -m "feat(briefs): org-scoped queries + mutations with authorization (integration-tested)"
```

---

### Task 4: Detalj stranica `/dashboard/[id]` + server actions

**Files:**

- Create: `src/app/(app)/dashboard/[id]/actions.ts`
- Create: `src/app/(app)/dashboard/[id]/page.tsx`

**Interfaces:**

- Consumes: `getBriefForOrg`, `updateBriefStatus`, `setBriefArchived` (Task 3); `BRIEF_STATUSES`, `statusLabel` (Task 2); `getAuth` (`@/lib/auth`), `getOrgForUser` (`@/lib/org`)
- Produces: ruta `/dashboard/[id]`; server akcije `updateStatusAction`, `toggleArchiveAction`

- [ ] **Step 1: Server akcije (autorizacija + Zod + revalidate)**

Kreiraj `src/app/(app)/dashboard/[id]/actions.ts`:

```ts
"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAuth } from "@/lib/auth";
import { getOrgForUser } from "@/lib/org";
import { setBriefArchived, updateBriefStatus } from "@/features/briefs/queries";
import { BRIEF_STATUSES } from "@/features/briefs/status";

// BRIEF_STATUSES je `as const` tuple → z.enum daje output tip BriefStatus.
const statusSchema = z.enum(BRIEF_STATUSES);

async function requireOrg() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const org = await getOrgForUser(session.user.id);
  if (!org) redirect("/onboarding");
  return org;
}

export async function updateStatusAction(briefId: string, formData: FormData) {
  const org = await requireOrg();
  const parsed = statusSchema.safeParse(formData.get("status"));
  if (!parsed.success) return;
  await updateBriefStatus(briefId, org.id, parsed.data);
  revalidatePath(`/dashboard/${briefId}`);
  revalidatePath("/dashboard");
}

export async function toggleArchiveAction(briefId: string, archived: boolean) {
  const org = await requireOrg();
  await setBriefArchived(briefId, org.id, archived);
  revalidatePath(`/dashboard/${briefId}`);
  revalidatePath("/dashboard");
}
```

Napomena o tipu: pošto je `BRIEF_STATUSES` `as const` tuple (Task 2), `z.enum(BRIEF_STATUSES)` daje output tip `BriefStatus`, pa se `parsed.data` prosleđuje `updateBriefStatus`-u bez ijednog `as`. Ako `tsc` ipak prijavi neusklađenost, uzrok je da `BRIEF_STATUSES` nije `as const` — vrati se na Task 2.

- [ ] **Step 2: Detalj stranica**

Kreiraj `src/app/(app)/dashboard/[id]/page.tsx`:

```tsx
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getAuth } from "@/lib/auth";
import { getOrgForUser } from "@/lib/org";
import { getBriefForOrg } from "@/features/briefs/queries";
import { BRIEF_STATUSES, statusLabel } from "@/features/briefs/status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toggleArchiveAction, updateStatusAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function BriefDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const org = await getOrgForUser(session.user.id);
  if (!org) redirect("/onboarding");

  const brief = await getBriefForOrg(id, org.id);
  if (!brief) notFound();

  const isArchived = brief.archivedAt !== null;
  const s = brief.structured;

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <Link href="/dashboard" className="text-sm text-muted-foreground">
        ← Nazad na listu
      </Link>

      <div className="mt-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{brief.clientName}</h1>
          <p className="text-sm text-muted-foreground">{brief.clientEmail}</p>
        </div>
        <Badge>{statusLabel(brief.status)}</Badge>
      </div>
      {isArchived ? (
        <p className="mt-2 text-sm text-muted-foreground">Arhivirano</p>
      ) : null}

      {/* Sirovo vs strukturirano */}
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section className="rounded-lg border p-4">
          <h2 className="text-sm font-medium text-muted-foreground">Sirovo</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm">{brief.rawRequest}</p>
        </section>
        <section className="rounded-lg border p-4">
          <h2 className="text-sm font-medium text-muted-foreground">
            Strukturirano
          </h2>
          {s === null ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Još nije strukturirano.
            </p>
          ) : (
            <dl className="mt-2 space-y-2 text-sm">
              <div>
                <dt className="font-medium">Obim</dt>
                <dd>{s.scope}</dd>
              </div>
              <div>
                <dt className="font-medium">Deliverables</dt>
                <dd>
                  <ul className="list-inside list-disc">
                    {s.deliverables.map((d, i) => (
                      <li key={i}>{d}</li>
                    ))}
                  </ul>
                </dd>
              </div>
              <div>
                <dt className="font-medium">Rok</dt>
                <dd>{s.deadline ?? "—"}</dd>
              </div>
              <div>
                <dt className="font-medium">Budžet</dt>
                <dd>{s.budget ?? "—"}</dd>
              </div>
              <div>
                <dt className="font-medium">Otvorena pitanja</dt>
                <dd>
                  <ul className="list-inside list-disc">
                    {s.openQuestions.map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ul>
                </dd>
              </div>
              <div>
                <dt className="font-medium">Procena</dt>
                <dd>{s.sizeEstimate}</dd>
              </div>
            </dl>
          )}
        </section>
      </div>

      {/* Akcije */}
      <div className="mt-6 flex flex-wrap items-end gap-4">
        <form
          action={updateStatusAction.bind(null, brief.id)}
          className="flex items-end gap-2"
        >
          <label className="text-sm">
            Status
            <select
              name="status"
              defaultValue={brief.status}
              className="ml-2 rounded border px-2 py-1 text-sm"
            >
              {BRIEF_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {statusLabel(st)}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit" variant="secondary">
            Sačuvaj
          </Button>
        </form>

        <form action={toggleArchiveAction.bind(null, brief.id, !isArchived)}>
          <Button type="submit" variant="outline">
            {isArchived ? "Vrati iz arhive" : "Arhiviraj"}
          </Button>
        </form>
      </div>
    </main>
  );
}
```

- [ ] **Step 3: Verifikuj build + tipove**

Run: `npx tsc --noEmit && npx eslint src/app/\(app\)/dashboard/\[id\]/`
Expected: bez grešaka.
Napomena (Next 16): ako `tsc`/build prijavi grešku oko `PageProps`/`params`, proveri obrazac u `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/dynamic-routes.md` — očekivani oblik je `params: Promise<{ id: string }>` uz `await params`.

- [ ] **Step 4: Ručna provera (dev)**

Pokreni `npm run dev`, uloguj se, otvori brief sa liste. Proveri: prikaz sirovo/strukturirano, promena statusa (Sačuvaj → badge se menja), Arhiviraj/Vrati. Otvori tuđi/izmišljen `/dashboard/<random-uuid>` → očekivano 404.

- [ ] **Step 5: Commit**

```bash
git add "src/app/(app)/dashboard/[id]"
git commit -m "feat(app): brief detail page with status + archive actions (org-authorized)"
```

---

### Task 5: Lista — linkovi, badge, toggle arhive

**Files:**

- Modify: `src/app/(app)/dashboard/page.tsx`

**Interfaces:**

- Consumes: `statusLabel` (Task 2); postojeći `briefs`, `getOrgForUser`, `getDb`
- Produces: lista sa linkovima ka detalju, status badge, `?archived=1` toggle

- [ ] **Step 1: Ažuriraj dashboard stranicu**

U `src/app/(app)/dashboard/page.tsx` zameni upit i render. Dodaj `searchParams`, filtriraj po `archivedAt`, renderuj linkove + badge + toggle. Ključne izmene (zameni postojeći `rows` upit i `rows.length === 0 ? ... : ...` blok):

```tsx
import { and, desc, eq, isNotNull, isNull } from "drizzle-orm";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { statusLabel } from "@/features/briefs/status";
// ... postojeći importi ostaju ...

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ archived?: string }>;
}) {
  // ... postojeći auth + org blok ostaje nepromenjen ...
  const { archived } = await searchParams;
  const showArchived = archived === "1";

  const rows = await getDb()
    .select()
    .from(briefs)
    .where(
      and(
        eq(briefs.orgId, org.id),
        showArchived ? isNotNull(briefs.archivedAt) : isNull(briefs.archivedAt),
      ),
    )
    .orderBy(desc(briefs.createdAt));

  // ... base/publicUrl blok ostaje ...

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      {/* ... header + ShareLink ostaju ... */}

      <div className="mt-6 flex gap-4 text-sm">
        <Link
          href="/dashboard"
          className={!showArchived ? "font-medium" : "text-muted-foreground"}
        >
          Aktivni
        </Link>
        <Link
          href="/dashboard?archived=1"
          className={showArchived ? "font-medium" : "text-muted-foreground"}
        >
          Arhiva
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="mt-10 rounded-lg border border-dashed p-10 text-center">
          <p className="font-medium">
            {showArchived ? "Arhiva je prazna" : "Još nema zahteva"}
          </p>
          {!showArchived ? (
            <p className="mt-1 text-sm text-muted-foreground">
              Podeli link iznad — prijave se pojavljuju ovde.
            </p>
          ) : null}
        </div>
      ) : (
        <ul className="mt-6 space-y-2">
          {rows.map((b) => (
            <li key={b.id}>
              <Link
                href={`/dashboard/${b.id}`}
                className="flex items-center justify-between rounded border p-3 hover:bg-accent"
              >
                <span>{b.clientName}</span>
                <Badge>{statusLabel(b.status)}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
```

Zadrži postojeće importe koji su i dalje u upotrebi (`headers`, `redirect`, `getAuth`, `getDb`, `getOrgForUser`, `briefs`, `SignOutButton`, `ShareLink`, `dynamic`). Ukloni `desc`/`eq` duplikate ako se sudaraju sa novim import redom.

- [ ] **Step 2: Verifikuj**

Run: `npx tsc --noEmit && npx eslint src/app/\(app\)/dashboard/page.tsx`
Expected: bez grešaka.

- [ ] **Step 3: Ručna provera (dev)**

Lista pokazuje aktivne; klik vodi na detalj; „Arhiva" tab pokazuje arhivirane; badge prikazuje srpski status.

- [ ] **Step 4: Commit**

```bash
git add "src/app/(app)/dashboard/page.tsx"
git commit -m "feat(app): dashboard list links to detail, status badge, archive toggle"
```

---

### Task 6: Seed — kompletan demo nalog

**Files:**

- Create: `scripts/seed.ts`
- Modify: `package.json` (devDep `tsx` + `seed` script)

**Interfaces:**

- Consumes: `getAuth` (Better Auth `api.signUpEmail`), `createOrgForUser`, `getDb`, `orgs`, `users`, `briefs`, `stubStructuredBrief`
- Produces: `npm run seed` → demo nalog (login ispisan na kraju)

- [ ] **Step 1: Dodaj tsx i seed script**

Run: `npm install -D tsx`
Zatim u `package.json` "scripts" dodaj (učitava env preko node `--env-file`):

```json
    "seed": "tsx --env-file=.env.local scripts/seed.ts",
```

- [ ] **Step 2: Napiši seed skriptu**

Kreiraj `scripts/seed.ts`. Koristi **relativne importe** (van `src/`, alias `@/` se ne mora resolvovati u tsx runtime-u):

```ts
import { eq } from "drizzle-orm";
import { getAuth } from "../src/lib/auth";
import { getDb } from "../src/lib/db";
import { orgs, users } from "../src/lib/db/schema";
import { briefs } from "../src/features/briefs/schema";
import { createOrgForUser } from "../src/lib/org";
import { stubStructuredBrief } from "../src/features/briefs/stub-structured-brief";
import type { BriefStatus } from "../src/features/briefs/status";

const DEMO_EMAIL = "demo@briefbox.app";
const DEMO_PASSWORD = "demo-briefbox-2026";
const DEMO_NAME = "Demo Freelancer";
const DEMO_STUDIO = "Demo Studio";
const DEMO_SLUG = "demo-studio";

type SeedBrief = {
  clientName: string;
  clientEmail: string;
  rawRequest: string;
  status: BriefStatus;
  archived?: boolean;
};

const SEED_BRIEFS: SeedBrief[] = [
  {
    clientName: "Marko Jovanović",
    clientEmail: "marko@primer.rs",
    rawRequest:
      "Treba mi redizajn sajta za malu kancelariju. Dizajn, 5 stranica, kontakt forma. Rok kraj avgusta.",
    status: "new",
  },
  {
    clientName: "Ana Petrović",
    clientEmail: "ana@primer.rs",
    rawRequest: "- Logo\n- Vizit karta\n- Memorandum\nBudžet oko 800 EUR.",
    status: "negotiating",
  },
  {
    clientName: "Nikola Ilić",
    clientEmail: "nikola@primer.rs",
    rawRequest:
      "Landing stranica za lansiranje proizvoda, sa animacijama i newsletter prijavom. Hitno, za dve nedelje.",
    status: "accepted",
  },
  {
    clientName: "Jelena Marković",
    clientEmail: "jelena@primer.rs",
    rawRequest: "Mobilna aplikacija, nisam siguran šta tačno treba.",
    status: "rejected",
  },
  {
    clientName: "Stefan Đorđević",
    clientEmail: "stefan@primer.rs",
    rawRequest:
      "3 banera za kampanju + objave za Instagram (10 objava). Budžet 500 EUR, rok 10 dana.",
    status: "accepted",
    archived: true,
  },
];

async function main() {
  const db = getDb();

  // Reset-safe: obriši org (cascade briše briefs/membership/subscription) i usera.
  await db.delete(orgs).where(eq(orgs.slug, DEMO_SLUG));
  await db.delete(users).where(eq(users.email, DEMO_EMAIL));

  // Kreiraj usera preko Better Auth (tačan hash/format lozinke).
  const signUp = await getAuth().api.signUpEmail({
    body: { name: DEMO_NAME, email: DEMO_EMAIL, password: DEMO_PASSWORD },
  });
  const userId = signUp.user.id;

  const org = await createOrgForUser({ userId, name: DEMO_STUDIO });

  for (const b of SEED_BRIEFS) {
    const structured = stubStructuredBrief({
      clientName: b.clientName,
      rawRequest: b.rawRequest,
    });
    await db.insert(briefs).values({
      orgId: org.id,
      clientName: b.clientName,
      clientEmail: b.clientEmail,
      rawRequest: b.rawRequest,
      status: b.status,
      structured,
      archivedAt: b.archived ? new Date() : null,
    });
  }

  const base = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
  console.log("Seed gotov.");
  console.log(`  Login: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
  console.log(`  Dashboard: ${base}/dashboard`);
  console.log(`  Javni link: ${base}/b/${org.slug}`);
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed pao:", err);
  process.exit(1);
});
```

Napomena: `createOrgForUser` generiše slug iz imena (`slugify("Demo Studio")` → `demo-studio`), pa `DEMO_SLUG` mora odgovarati tom rezultatu (koristi se samo za reset-brisanje). Ako `slugify` da drugačiji rezultat, uskladi `DEMO_SLUG`.

- [ ] **Step 3: Pokreni seed**

Run: `npm run seed` (zahteva pokrenut `briefbox-test-pg` i primenjene migracije 0000–0002; ako 0002 nije primenjena: `npm run db:migrate`)
Expected: ispis „Seed gotov." sa login podacima; bez grešaka. Ponovni `npm run seed` mora raditi bez duplikata (reset-safe).

- [ ] **Step 4: Kapije + commit**

```bash
npx tsc --noEmit && npx eslint . && npx vitest run
git add scripts/seed.ts package.json package-lock.json
git commit -m "feat(seed): reset-safe demo account (user+org+briefs with stub structure)"
```

---

## Van opsega (napomene, ne taskovi)

- Free-plan limit (5/mesec) + paywall → ink. 5.
- AI **live** poziv → ink. 4; seed koristi `stubStructuredBrief` (nula tokena).
- Javni intake `/b/[slug]` → ink. 3 (dashboard share link do tada daje 404).

## Self-Review

- **Spec coverage:** archivedAt+migracija → T1; status labele → T2; autorizacija (`getBriefForOrg`)+mutacije → T3; detalj stranica (sirovo vs strukturirano, status, arhiva) → T4; lista (linkovi/badge/toggle) → T5; seed (ceo demo nalog, reset-safe, stub structure, razni statusi+arhiva) → T6. ✓
- **Placeholder scan:** svaki korak ima konkretan kod/komandu; nema TBD/TODO. ✓
- **Type consistency:** `Brief` (T3) = `briefs.$inferSelect`; `BriefStatus`/`BRIEF_STATUSES`/`statusLabel` (T2) korišćeni u T3/T4/T5; `getBriefForOrg`/`updateBriefStatus`/`setBriefArchived` potpisi identični kroz T3→T4; `stubStructuredBrief` potpis (`StructureBriefInput`) usklađen u T6; `params: Promise<{id}>` (T4) po Next 16 docs. ✓
- **Autorizacija:** WHERE `orgId` u sve tri query/mutacije (T3), integraciono testirano; akcije (T4) izvode org iz sesije, ne iz klijenta. ✓
- **Otvoreno/rizik:** integracioni testovi zavise od lokalnog PG-a (skip na CI) — autorizacija se na CI ne testira automatski; whole-branch review to treba da uzme u obzir. Nema TS `as`/`any` pukotina (status tip teče kroz `z.enum(BRIEF_STATUSES)`).
