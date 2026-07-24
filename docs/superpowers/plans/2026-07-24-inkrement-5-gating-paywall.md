# Inkrement 5 — plan gating + paywall + demo-upgrade — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Free plan limit (5 briefova/mesec); briefovi preko limita „zaključani" iza paywall-a (lead sačuvan); demo-upgrade stub prebacuje na Pro i otključava sve. Vidljiv monetizacijski tok za Loom.

**Architecture:** Generični plan lookup/upgrade u `lib/billing/plan.ts`. Domenska gating logika u `features/briefs/gating.ts` — čista funkcija `lockedBriefIds` (TDD) + `getLockInfo(orgId)` (plan + zaključani id-jevi tekućeg meseca). Paywall na detalju + lokot/banner na listi; `upgradeToProAction` (org iz sesije, demo stub).

**Tech Stack:** Next.js 16 App Router, TS strict, Drizzle+PG, Vitest, lucide-react. Repo koristi **pnpm**. Bez novih zavisnosti.

## Global Constraints

- TypeScript strict, **nula `any`**. `noUncheckedIndexedAccess` uključen.
- **Plan gating je kritičan modul (CLAUDE.md) — TDD obavezan** za `lockedBriefIds`; org se izvodi iz sesije na svakoj mutaciji/proveri, nikad sa klijenta.
- Granice: `lib/billing/plan.ts` GENERIČNO — NE uvozi `features/`. `features/briefs/gating.ts` sme `lib/billing` + `lib/db`.
- Demo-upgrade je stub bez plaćanja — `// TODO(connect): pravi Stripe Checkout + webhook (verifikacija + idempotencija)` na `setPlan`.
- Gejtuje se samo TEKUĆI kalendarski mesec; briefovi iz prethodnih meseci otključani.
- Komentari/tekst na srpskom (uz dijakritike).
- Kapije posle svakog taska: `npx tsc --noEmit`, `npx eslint .`, `npx vitest run`; `npx next build` gde task dira rutu.
- Integracioni testovi (skipIf `!DATABASE_URL`) rade lokalno protiv `briefbox-test-pg`.

---

### Task 1: Plan lookup + demo upgrade (lib/billing/plan.ts)

**Files:**

- Create: `src/lib/billing/plan.ts`
- Create: `src/lib/billing/plan.integration.test.ts`

**Interfaces:**

- Consumes: `getDb` (`@/lib/db`), `subscriptions`, `plan` enum (`@/lib/db/schema`)
- Produces:
  - `type Plan = (typeof plan.enumValues)[number]` (`"free" | "pro"`)
  - `getSubscriptionPlan(orgId: string): Promise<Plan>` — default `"free"` ako red fali
  - `setPlan(orgId: string, plan: Plan): Promise<void>`

- [ ] **Step 1: Napiši padajući integracioni test**

Kreiraj `src/lib/billing/plan.integration.test.ts`:

```ts
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { orgs, subscriptions } from "@/lib/db/schema";
import { getSubscriptionPlan, setPlan } from "@/lib/billing/plan";

describe.skipIf(!process.env.DATABASE_URL)("plan (integration)", () => {
  const db = getDb();
  const slug = "plan-itest-" + process.pid;
  let orgId = "";

  beforeAll(async () => {
    const [o] = await db
      .insert(orgs)
      .values({ name: "Plan Test", slug })
      .returning({ id: orgs.id });
    if (!o) throw new Error("seed org failed");
    orgId = o.id;
    await db.insert(subscriptions).values({ orgId, plan: "free" });
  });

  afterAll(async () => {
    await db.delete(orgs).where(eq(orgs.id, orgId));
  });

  it("getSubscriptionPlan vraća free po defaultu", async () => {
    expect(await getSubscriptionPlan(orgId)).toBe("free");
  });

  it("getSubscriptionPlan vraća free za org bez subscription reda", async () => {
    const [o2] = await db
      .insert(orgs)
      .values({ name: "No Sub", slug: "nosub-" + process.pid })
      .returning({ id: orgs.id });
    if (!o2) throw new Error("seed failed");
    expect(await getSubscriptionPlan(o2.id)).toBe("free");
    await db.delete(orgs).where(eq(orgs.id, o2.id));
  });

  it("setPlan prebacuje na pro i čita se nazad", async () => {
    await setPlan(orgId, "pro");
    expect(await getSubscriptionPlan(orgId)).toBe("pro");
  });
});
```

- [ ] **Step 2: Pokreni — mora da padne (ne skip)**

Run: `npx vitest run src/lib/billing/plan.integration.test.ts`
Expected: FAIL — `@/lib/billing/plan` ne postoji. Ako skip: DATABASE_URL/PG problem.

- [ ] **Step 3: Implementiraj**

Kreiraj `src/lib/billing/plan.ts`:

```ts
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { plan, subscriptions } from "@/lib/db/schema";

export type Plan = (typeof plan.enumValues)[number];

/** Aktivan plan org-a; "free" ako subscription red ne postoji. */
export async function getSubscriptionPlan(orgId: string): Promise<Plan> {
  const rows = await getDb()
    .select({ plan: subscriptions.plan })
    .from(subscriptions)
    .where(eq(subscriptions.orgId, orgId))
    .limit(1);
  return rows[0]?.plan ?? "free";
}

/**
 * Postavlja plan org-a. DEMO stub — bez plaćanja.
 * TODO(connect): zameniti pravim Stripe Checkout + webhook (verifikacija + idempotencija).
 */
export async function setPlan(orgId: string, newPlan: Plan): Promise<void> {
  await getDb()
    .update(subscriptions)
    .set({ plan: newPlan, updatedAt: new Date() })
    .where(eq(subscriptions.orgId, orgId));
}
```

- [ ] **Step 4: Pokreni — mora da prođe**

Run: `npx vitest run src/lib/billing/plan.integration.test.ts`
Expected: PASS (3 testa).

- [ ] **Step 5: Kapije + commit**

```bash
npx tsc --noEmit && npx eslint . && npx vitest run
git add src/lib/billing/plan.ts src/lib/billing/plan.integration.test.ts
git commit -m "feat(billing): getSubscriptionPlan + setPlan (demo-upgrade stub)"
```

---

### Task 2: Gating logika (features/briefs/gating.ts)

**Files:**

- Create: `src/features/briefs/gating.ts`
- Test: `src/features/briefs/gating.test.ts` (čista, CI-safe)
- Test: `src/features/briefs/gating.integration.test.ts`

**Interfaces:**

- Consumes: `Plan`, `getSubscriptionPlan` (`@/lib/billing/plan`); `getDb`, `briefs`
- Produces:
  - `FREE_MONTHLY_LIMIT = 5`
  - `lockedBriefIds(monthBriefs: { id: string; createdAt: Date }[], plan: Plan, limit: number): Set<string>` (čista)
  - `getLockInfo(orgId: string): Promise<{ lockedIds: Set<string>; plan: Plan }>`

- [ ] **Step 1: Napiši padajuće čiste testove (TDD, kritičan modul)**

Kreiraj `src/features/briefs/gating.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { FREE_MONTHLY_LIMIT, lockedBriefIds } from "@/features/briefs/gating";

function mk(n: number) {
  // n briefova rastućih createdAt; id = "b0".."b{n-1}"
  return Array.from({ length: n }, (_, i) => ({
    id: `b${i}`,
    createdAt: new Date(2026, 6, i + 1),
  }));
}

describe("lockedBriefIds", () => {
  it("pro plan: ništa nije zaključano", () => {
    expect(lockedBriefIds(mk(9), "pro", FREE_MONTHLY_LIMIT).size).toBe(0);
  });

  it("free ispod limita: ništa zaključano", () => {
    expect(lockedBriefIds(mk(5), "free", FREE_MONTHLY_LIMIT).size).toBe(0);
  });

  it("free iznad limita: zaključani 6. i dalje (po createdAt asc)", () => {
    const locked = lockedBriefIds(mk(7), "free", FREE_MONTHLY_LIMIT);
    expect([...locked].sort()).toEqual(["b5", "b6"]);
  });

  it("sort je po createdAt, ne po ulaznom redosledu", () => {
    const shuffled = [
      { id: "late", createdAt: new Date(2026, 6, 10) },
      { id: "early", createdAt: new Date(2026, 6, 1) },
      { id: "mid", createdAt: new Date(2026, 6, 5) },
    ];
    // limit 2 → samo najkasniji zaključan
    expect([...lockedBriefIds(shuffled, "free", 2)]).toEqual(["late"]);
  });
});
```

- [ ] **Step 2: Pokreni — mora da padne**

Run: `npx vitest run src/features/briefs/gating.test.ts`
Expected: FAIL — modul ne postoji.

- [ ] **Step 3: Implementiraj gating.ts**

Kreiraj `src/features/briefs/gating.ts`:

```ts
import { and, eq, gte } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { getSubscriptionPlan, type Plan } from "@/lib/billing/plan";
import { briefs } from "@/features/briefs/schema";

export const FREE_MONTHLY_LIMIT = 5;

/**
 * Čista funkcija: id-jevi zaključanih briefova. Pro → prazan skup.
 * Free → briefovi sortirani po createdAt asc; zaključani su oni od indeksa
 * `limit` naviše (6. i dalje kad je limit 5).
 */
export function lockedBriefIds(
  monthBriefs: { id: string; createdAt: Date }[],
  plan: Plan,
  limit: number,
): Set<string> {
  if (plan === "pro") return new Set();
  const sorted = [...monthBriefs].sort(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
  );
  return new Set(sorted.slice(limit).map((b) => b.id));
}

/** Plan + zaključani id-jevi briefova org-a u tekućem kalendarskom mesecu. */
export async function getLockInfo(
  orgId: string,
): Promise<{ lockedIds: Set<string>; plan: Plan }> {
  const plan = await getSubscriptionPlan(orgId);
  if (plan === "pro") return { lockedIds: new Set(), plan };

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const rows = await getDb()
    .select({ id: briefs.id, createdAt: briefs.createdAt })
    .from(briefs)
    .where(and(eq(briefs.orgId, orgId), gte(briefs.createdAt, monthStart)));

  return { lockedIds: lockedBriefIds(rows, plan, FREE_MONTHLY_LIMIT), plan };
}
```

- [ ] **Step 4: Pokreni — čisti testovi prolaze**

Run: `npx vitest run src/features/briefs/gating.test.ts`
Expected: PASS (4 testa).

- [ ] **Step 5: Napiši integracioni test za getLockInfo**

Kreiraj `src/features/briefs/gating.integration.test.ts`:

```ts
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { orgs, subscriptions } from "@/lib/db/schema";
import { briefs } from "@/features/briefs/schema";
import { setPlan } from "@/lib/billing/plan";
import { getLockInfo } from "@/features/briefs/gating";

describe.skipIf(!process.env.DATABASE_URL)("getLockInfo (integration)", () => {
  const db = getDb();
  const slug = "lock-itest-" + process.pid;
  let orgId = "";
  const ids: string[] = [];

  beforeAll(async () => {
    const [o] = await db
      .insert(orgs)
      .values({ name: "Lock Test", slug })
      .returning({ id: orgs.id });
    if (!o) throw new Error("seed org failed");
    orgId = o.id;
    await db.insert(subscriptions).values({ orgId, plan: "free" });
    // 7 briefova, createdAt u tekućem mesecu, rastući
    const now = new Date();
    for (let i = 0; i < 7; i++) {
      const [b] = await db
        .insert(briefs)
        .values({
          orgId,
          clientName: `K${i}`,
          clientEmail: `k${i}@primer.rs`,
          rawRequest: "x",
          createdAt: new Date(now.getFullYear(), now.getMonth(), 1, 0, i),
        })
        .returning({ id: briefs.id });
      if (!b) throw new Error("seed brief failed");
      ids.push(b.id);
    }
  });

  afterAll(async () => {
    await db.delete(orgs).where(eq(orgs.id, orgId));
  });

  it("free iznad limita: 2 zaključana (6. i 7.)", async () => {
    const { lockedIds, plan } = await getLockInfo(orgId);
    expect(plan).toBe("free");
    expect(lockedIds.size).toBe(2);
    expect(lockedIds.has(ids[5]!)).toBe(true);
    expect(lockedIds.has(ids[6]!)).toBe(true);
    expect(lockedIds.has(ids[0]!)).toBe(false);
  });

  it("pro: ništa zaključano", async () => {
    await setPlan(orgId, "pro");
    const { lockedIds } = await getLockInfo(orgId);
    expect(lockedIds.size).toBe(0);
    await setPlan(orgId, "free");
  });
});
```

- [ ] **Step 6: Pokreni — integracioni prolaze**

Run: `npx vitest run src/features/briefs/gating.integration.test.ts`
Expected: PASS (2 testa). Zahteva PG + migracije.

- [ ] **Step 7: Kapije + commit**

```bash
npx tsc --noEmit && npx eslint . && npx vitest run
git add src/features/briefs/gating.ts src/features/briefs/gating.test.ts src/features/briefs/gating.integration.test.ts
git commit -m "feat(briefs): monthly-limit gating (lockedBriefIds pure + getLockInfo)"
```

---

### Task 3: Demo-upgrade akcija + paywall na detalju

**Files:**

- Create: `src/app/(app)/dashboard/actions.ts`
- Modify: `src/app/(app)/dashboard/[id]/page.tsx`

**Interfaces:**

- Consumes: `setPlan` (`@/lib/billing/plan`), `getLockInfo` (`@/features/briefs/gating`), `getAuth`, `getOrgForUser`, `getBriefForOrg`
- Produces: `upgradeToProAction()`; paywall render na zaključanom briefu

- [ ] **Step 1: Deljena upgrade akcija**

Kreiraj `src/app/(app)/dashboard/actions.ts`:

```ts
"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getAuth } from "@/lib/auth";
import { getOrgForUser } from "@/lib/org";
import { setPlan } from "@/lib/billing/plan";

/** Demo-upgrade na Pro (bez plaćanja). Org iz sesije. */
export async function upgradeToProAction() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const org = await getOrgForUser(session.user.id);
  if (!org) redirect("/onboarding");
  await setPlan(org.id, "pro");
  revalidatePath("/dashboard");
}
```

- [ ] **Step 2: Paywall na detalju**

U `src/app/(app)/dashboard/[id]/page.tsx`: posle `getBriefForOrg` (autorizacija), izračunaj zaključanost i renderuj paywall umesto sadržaja+akcija ako je zaključan. Dodaj importe:

```tsx
import { getLockInfo } from "@/features/briefs/gating";
import { upgradeToProAction } from "../actions";
```

Posle `if (!brief) notFound();` dodaj:

```tsx
const { lockedIds } = await getLockInfo(org.id);
const isLocked = lockedIds.has(brief.id);
```

Zameni telo koje prikazuje sirovo/strukturirano + akcije tako da, kada `isLocked`, prikaže paywall (i preskoči prikaz sadržaja/akcija). Paywall blok (umesto grid-a i akcija):

```tsx
{
  isLocked ? (
    <section className="mt-6 rounded-lg border p-8 text-center">
      <h2 className="text-lg font-semibold">Zahtev je preko free limita</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Dostigao si 5 zahteva ovog meseca. Pređi na Pro da otvoriš ovaj i sve
        buduće zahteve — neograničeno.
      </p>
      <form action={upgradeToProAction} className="mt-4">
        <Button type="submit">Upgrade na Pro</Button>
      </form>
    </section>
  ) : (
    <>
      {/* postojeći „Sirovo vs strukturirano" grid + Akcije blok ostaju ovde */}
    </>
  );
}
```

(Header sa imenom klijenta + status badge + „Nazad na listu" ostaju iznad, uvek vidljivi. Zadrži postojeći `dynamic = "force-dynamic"`.)

- [ ] **Step 3: Kapije (tipovi + build)**

Run: `npx tsc --noEmit && npx eslint . && npx next build`
Expected: bez grešaka; build prolazi.

- [ ] **Step 4: Commit**

```bash
git add "src/app/(app)/dashboard/actions.ts" "src/app/(app)/dashboard/[id]/page.tsx"
git commit -m "feat(app): paywall on locked brief detail + demo upgradeToPro action"
```

---

### Task 4: Lista — lokot + paywall banner

**Files:**

- Modify: `src/app/(app)/dashboard/page.tsx`

**Interfaces:**

- Consumes: `getLockInfo` (`@/features/briefs/gating`), `upgradeToProAction` (`./actions`), `Lock` (lucide-react), `Button`
- Produces: lokot uz zaključane stavke; paywall banner kad ima zaključanih

- [ ] **Step 1: Ažuriraj dashboard listu**

U `src/app/(app)/dashboard/page.tsx` dodaj importe:

```tsx
import { Lock } from "lucide-react";
import { getLockInfo } from "@/features/briefs/gating";
import { upgradeToProAction } from "./actions";
import { Button } from "@/components/ui/button";
```

Posle učitavanja `org` (i pre/uz `rows`), dodaj:

```tsx
const { lockedIds } = await getLockInfo(org.id);
```

Iznad liste (posle Aktivni/Arhiva toggle-a), dodaj banner kad ima zaključanih:

```tsx
{
  lockedIds.size > 0 ? (
    <div className="mt-4 flex items-center justify-between rounded-lg border border-amber-300 bg-amber-50 p-4">
      <p className="text-sm">
        {lockedIds.size} zahteva zaključano ovog meseca (free limit: 5).
      </p>
      <form action={upgradeToProAction}>
        <Button type="submit" size="sm">
          Upgrade na Pro
        </Button>
      </form>
    </div>
  ) : null;
}
```

U render stavke liste, dodaj lokot kad je zaključana. Zameni badge deo stavke:

```tsx
<span className="flex items-center gap-2">
  {lockedIds.has(b.id) ? (
    <Lock className="h-4 w-4 text-muted-foreground" aria-label="Zaključano" />
  ) : null}
  <Badge>{statusLabel(b.status)}</Badge>
</span>
```

(Stavke ostaju `Link` ka `/dashboard/[id]` — klik na zaključanu vodi na detalj koji prikaže paywall.)

- [ ] **Step 2: Kapije**

Run: `npx tsc --noEmit && npx eslint . && npx next build`
Expected: bez grešaka; build prolazi.

- [ ] **Step 3: Commit**

```bash
git add "src/app/(app)/dashboard/page.tsx"
git commit -m "feat(app): dashboard lock icons + paywall banner"
```

---

### Task 5: Seed — vidljiv paywall (7 briefova ovog meseca)

**Files:**

- Modify: `scripts/seed.ts`

**Interfaces:**

- Consumes: postojeći seed obrazac
- Produces: demo nalog sa 7 briefova u tekućem mesecu (2 zaključana na free)

- [ ] **Step 1: Proširi SEED_BRIEFS na 7**

U `scripts/seed.ts`, dodaj još 2 unosa u `SEED_BRIEFS` (ukupno 7), tako da free demo nalog ima 2 zaključana. Zadrži postojećih 5; dodaj:

```ts
  {
    clientName: "Petar Kostić",
    clientEmail: "petar@primer.rs",
    rawRequest:
      "Email newsletter šablon + setup u Mailchimp-u. Budžet 300 EUR.",
    status: "new",
  },
  {
    clientName: "Milica Savić",
    clientEmail: "milica@primer.rs",
    rawRequest:
      "Prezentacija za investitore, 12 slajdova, dizajn + copywriting. Rok 3 nedelje.",
    status: "new",
  },
```

Napomena: svi seed briefovi dobijaju `createdAt = now()` (default), tj. tekući mesec — pa su 6. i 7. zaključani dok je nalog na free planu. Demo nalog ostaje free (ne pozivaj setPlan u seed-u).

- [ ] **Step 2: Pokreni seed (reset-safe)**

Run: `pnpm run seed`
Expected: „Seed gotov." bez grešaka; ponovni run bez duplikata.

- [ ] **Step 3: Kapije + commit**

```bash
npx tsc --noEmit && npx eslint . && npx vitest run
git add scripts/seed.ts
git commit -m "feat(seed): 7 briefs so free-plan paywall (2 locked) shows in demo"
```

---

## Van opsega (napomene, ne taskovi)

- Pravi Stripe (Checkout, webhooks sa verifikacijom+idempotencijom, customer portal) → connect faza (`TODO(connect)` na `setPlan`).
- AI predlog odgovora klijentu (Pro-only) → kasniji inkrement.

## Self-Review

- **Spec coverage:** plan lookup/upgrade → T1; gating logika (`lockedBriefIds` čista + `getLockInfo`) → T2; paywall na detalju + upgrade akcija → T3; lokot + banner na listi → T4; seed sa vidljivim paywall-om → T5. Pravi Stripe + AI predlog svesno odloženi. ✓
- **Placeholder scan:** svaki korak ima konkretan kod/komandu; `TODO(connect)` je namerni marker. ✓
- **Type consistency:** `Plan` (T1) korišćen u T2; `lockedBriefIds`/`getLockInfo` (T2) potpisi korišćeni u T3/T4; `getSubscriptionPlan`/`setPlan` (T1) u T2/T3; `upgradeToProAction` (T3) u T4. ✓
- **Kritičnost/TDD:** `lockedBriefIds` čista funkcija TDD-pokrivena (T2, CI-safe); `getLockInfo`/plan integracioni; org iz sesije u `upgradeToProAction` (T3). ✓
- **Granice:** `lib/billing/plan.ts` ne uvozi features/; `gating.ts` uvozi lib/billing + lib/db (features→lib OK). ✓
