# Studio Foundation + Dashboard Skeleton — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Posle signup-a korisnik dobija studio (org + javni slug) i skelet dashboarda sa listom briefova (za sada empty state), bez ijednog eksternog servisa.

**Architecture:** Čista logika (slug) izdvojena u `lib/` i pokrivena unit testovima; kreiranje org-a je tanka transakcija nad lokalnim PG-om (ručna verifikacija); UI prati postojeće obrasce repoa (server komponente, `getAuth().api.getSession`, `getDb()`), sa shadcn/ui za komponente.

**Tech Stack:** Next.js 16.2.10 (App Router, server actions), TypeScript strict, Drizzle + postgres-js, Better Auth, Tailwind v4 + shadcn/ui, lucide-react, react-hook-form + Zod, Vitest.

## Global Constraints

- TypeScript strict, **nula `any`** — svaka kapija mora biti zelena: `pnpm typecheck` · `pnpm lint` · `pnpm test`.
- `lib/` NE sme da importuje `features/` (generično vs domensko, `CLAUDE.md`).
- Nijedan eksterni ključ u ovom inkrementu; radi na lokalnom PG-u `briefbox-test-pg` (port 55432), `.env.local` već podešen.
- Pre pisanja Next-specifičnog koda pročitati relevantan fajl u `node_modules/next/dist/docs/` (`AGENTS.md`).
- Vitest pokriva samo biznis logiku; UI bez testova. Testovi koji zahtevaju PG se NE stavljaju u CI putanju (`src/**/*.test.ts`) — org transakcija se verifikuje ručno.
- Auth email+lozinka već radi; Google OAuth i reset su van ovog inkrementa.
- Session se čita server-side: `const session = await getAuth().api.getSession({ headers: await headers() })`; `session.user.id`, `session.user.email`.

---

### Task 1: shadcn/ui + lucide setup

**Files:**

- Modify: `package.json` (nove dev/runtime deps), `src/app/globals.css`, `components.json` (Create)
- Create: `src/components/ui/button.tsx`, `src/components/ui/input.tsx`, `src/components/ui/card.tsx`, `src/components/ui/badge.tsx`, `src/lib/utils.ts`

**Interfaces:**

- Produces: `cn(...)` iz `@/lib/utils`; komponente `Button`, `Input`, `Card`/`CardHeader`/`CardContent`, `Badge` iz `@/components/ui/*`.

- [ ] **Step 1: Inicijalizuj shadcn (Tailwind v4)**

Run: `pnpm dlx shadcn@latest init`
Odgovori: base color `neutral`, CSS variables `yes`. Ako CLI prijavi nekompatibilnost sa Next 16, prvo pročitati `node_modules/next/dist/docs/01-app` (styling/tailwind) i uskladiti `globals.css` ručno.
Expected: kreiran `components.json`, `src/lib/utils.ts` sa `cn`, ažuriran `globals.css`.

- [ ] **Step 2: Dodaj komponente i lucide**

Run: `pnpm dlx shadcn@latest add button input card badge dropdown-menu` i `pnpm add lucide-react`
Expected: fajlovi u `src/components/ui/`, `lucide-react` u `package.json`.

- [ ] **Step 3: Kapije**

Run: `pnpm typecheck && pnpm lint`
Expected: PASS (nula grešaka).

- [ ] **Step 4: Commit** (uz odobrenje vlasnika — vidi napomenu o commit-u na dnu)

```bash
git add -A
git commit -m "chore(ui): init shadcn/ui + lucide app-shell primitives"
```

---

### Task 2: `slugify` — čista funkcija (TDD)

**Files:**

- Create: `src/lib/slug.ts`
- Test: `src/lib/slug.test.ts`

**Interfaces:**

- Produces: `slugify(input: string): string` — kebab-case, ASCII, bez vodećih/pratećih crtica; prazan ulaz → `"studio"`.

- [ ] **Step 1: Napiši padajući test**

```ts
// src/lib/slug.test.ts
import { describe, expect, it } from "vitest";
import { slugify } from "@/lib/slug";

describe("slugify", () => {
  it("lowercases and hyphenates spaces", () => {
    expect(slugify("Acme Studio")).toBe("acme-studio");
  });
  it("strips diacritics to ASCII", () => {
    expect(slugify("Đakovački Ćevap")).toBe("dakovacki-cevap");
  });
  it("collapses non-alphanumerics and trims hyphens", () => {
    expect(slugify("  Hello___World!!  ")).toBe("hello-world");
  });
  it("falls back to 'studio' for empty/symbol-only input", () => {
    expect(slugify("!!!")).toBe("studio");
    expect(slugify("")).toBe("studio");
  });
});
```

- [ ] **Step 2: Pokreni test da padne**

Run: `pnpm test src/lib/slug.test.ts`
Expected: FAIL (`slugify` nije definisan).

- [ ] **Step 3: Minimalna implementacija**

```ts
// src/lib/slug.ts
/** Deterministic kebab-case slug from arbitrary studio-name input. */
export function slugify(input: string): string {
  const slug = input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // strip combining diacritics
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "studio";
}
```

- [ ] **Step 4: Pokreni test da prođe**

Run: `pnpm test src/lib/slug.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/slug.ts src/lib/slug.test.ts
git commit -m "feat(lib): slugify pure helper with tests"
```

---

### Task 3: `resolveUniqueSlug` — čista funkcija (TDD)

**Files:**

- Create: `src/lib/unique-slug.ts`
- Test: `src/lib/unique-slug.test.ts`

**Interfaces:**

- Consumes: ništa (prima injektovan `exists` checker, pa je testabilno bez DB-a).
- Produces: `resolveUniqueSlug(base: string, exists: (candidate: string) => Promise<boolean>): Promise<string>` — vraća `base` ako je slobodan, inače `base-2`, `base-3`, ...

- [ ] **Step 1: Napiši padajući test**

```ts
// src/lib/unique-slug.test.ts
import { describe, expect, it } from "vitest";
import { resolveUniqueSlug } from "@/lib/unique-slug";

describe("resolveUniqueSlug", () => {
  it("returns base when free", async () => {
    expect(await resolveUniqueSlug("acme", async () => false)).toBe("acme");
  });
  it("appends incrementing suffix on collisions", async () => {
    const taken = new Set(["acme", "acme-2"]);
    expect(await resolveUniqueSlug("acme", async (c) => taken.has(c))).toBe(
      "acme-3",
    );
  });
});
```

- [ ] **Step 2: Pokreni test da padne**

Run: `pnpm test src/lib/unique-slug.test.ts`
Expected: FAIL (`resolveUniqueSlug` nije definisan).

- [ ] **Step 3: Minimalna implementacija**

```ts
// src/lib/unique-slug.ts
/** Resolve `base` to the first free slug, probing base, base-2, base-3, ... */
export async function resolveUniqueSlug(
  base: string,
  exists: (candidate: string) => Promise<boolean>,
): Promise<string> {
  if (!(await exists(base))) return base;
  for (let n = 2; ; n++) {
    const candidate = `${base}-${n}`;
    if (!(await exists(candidate))) return candidate;
  }
}
```

- [ ] **Step 4: Pokreni test da prođe**

Run: `pnpm test src/lib/unique-slug.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/unique-slug.ts src/lib/unique-slug.test.ts
git commit -m "feat(lib): resolveUniqueSlug pure helper with tests"
```

---

### Task 4: `createOrgForUser` + `getOrgForUser` (DB transakcija, ručna verifikacija)

**Files:**

- Create: `src/lib/org.ts`

**Interfaces:**

- Consumes: `slugify` (`@/lib/slug`), `resolveUniqueSlug` (`@/lib/unique-slug`), `getDb` (`@/lib/db`), tabele `orgs`, `memberships`, `subscriptions` (`@/lib/db/schema`).
- Produces:
  - `getOrgForUser(userId: string): Promise<{ id: string; name: string; slug: string } | null>`
  - `createOrgForUser(params: { userId: string; name: string }): Promise<{ id: string; slug: string }>` — u JEDNOJ transakciji: org (unique slug) + membership(owner) + subscription(free). Ako user već ima org, vraća postojeći (ne pravi drugi).

- [ ] **Step 1: Implementacija**

```ts
// src/lib/org.ts
import { and, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { memberships, orgs, subscriptions } from "@/lib/db/schema";
import { slugify } from "@/lib/slug";
import { resolveUniqueSlug } from "@/lib/unique-slug";

export async function getOrgForUser(
  userId: string,
): Promise<{ id: string; name: string; slug: string } | null> {
  const rows = await getDb()
    .select({ id: orgs.id, name: orgs.name, slug: orgs.slug })
    .from(memberships)
    .innerJoin(orgs, eq(memberships.orgId, orgs.id))
    .where(eq(memberships.userId, userId))
    .limit(1);
  return rows[0] ?? null;
}

export async function createOrgForUser(params: {
  userId: string;
  name: string;
}): Promise<{ id: string; slug: string }> {
  const existing = await getOrgForUser(params.userId);
  if (existing) return { id: existing.id, slug: existing.slug };

  const db = getDb();
  const base = slugify(params.name);
  const slug = await resolveUniqueSlug(base, async (candidate) => {
    const hit = await db
      .select({ id: orgs.id })
      .from(orgs)
      .where(eq(orgs.slug, candidate))
      .limit(1);
    return hit.length > 0;
  });

  return db.transaction(async (tx) => {
    const [org] = await tx
      .insert(orgs)
      .values({ name: params.name, slug })
      .returning({ id: orgs.id, slug: orgs.slug });
    await tx
      .insert(memberships)
      .values({ userId: params.userId, orgId: org.id, role: "owner" });
    await tx.insert(subscriptions).values({ orgId: org.id, plan: "free" });
    return { id: org.id, slug: org.slug };
  });
}
```

- [ ] **Step 2: Kapije**

Run: `pnpm typecheck && pnpm lint && pnpm test`
Expected: PASS (nema novih testova; postojeći prolaze).

- [ ] **Step 3: Ručna verifikacija nad lokalnim PG-om**

Uz pokrenut `briefbox-test-pg` i `.env.local`, kroz `pnpm db:studio` ili privremenu skriptu potvrditi da poziv `createOrgForUser({ userId, name: "Acme Studio" })` kreira tačno jedan red u `orgs`, `memberships`(owner), `subscriptions`(free), i da drugi poziv za istog usera ne pravi novi org.
Expected: sve tri tabele popunjene atomično; ponovljeni poziv idempotentan.

- [ ] **Step 4: Commit**

```bash
git add src/lib/org.ts
git commit -m "feat(lib): createOrgForUser + getOrgForUser (org+membership+subscription tx)"
```

---

### Task 5: Onboarding (page + server action + gate)

**Files:**

- Create: `src/app/(app)/onboarding/page.tsx` (server), `src/app/(app)/onboarding/onboarding-form.tsx` (client), `src/app/(app)/onboarding/actions.ts`, `src/app/(app)/layout.tsx`

**Interfaces:**

- Consumes: `getAuth` (`@/lib/auth`), `getOrgForUser`/`createOrgForUser` (`@/lib/org`), `Button`/`Input` (`@/components/ui/*`).
- Produces: ruta `/onboarding` (server komponenta koja sklanja usera sa org-om na `/dashboard`, inače renderuje `<OnboardingForm />`); session gate u `(app)/layout.tsx`.

- [ ] **Step 1: Pročitaj Next docs za server actions**

Run: pregledati `node_modules/next/dist/docs/01-app` (server actions / forms) da se potvrdi tačan potpis (`"use server"`, `redirect`).

- [ ] **Step 2: Server action**

```ts
// src/app/(app)/onboarding/actions.ts
"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getAuth } from "@/lib/auth";
import { createOrgForUser } from "@/lib/org";

const schema = z.object({ name: z.string().trim().min(2).max(60) });

export async function createStudioAction(
  _prev: { error: string } | null,
  formData: FormData,
): Promise<{ error: string } | null> {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const parsed = schema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { error: "Ime studija: 2–60 karaktera." };

  await createOrgForUser({ userId: session.user.id, name: parsed.data.name });
  redirect("/dashboard");
}
```

- [ ] **Step 3: Onboarding client forma (useActionState)**

```tsx
// src/app/(app)/onboarding/onboarding-form.tsx
"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createStudioAction } from "./actions";

export function OnboardingForm() {
  const [state, action, pending] = useActionState(createStudioAction, null);
  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-2xl font-semibold">Nazovi svoj studio</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Ovo pravi tvoj javni link za prijem zahteva.
      </p>
      <form action={action} className="mt-6 space-y-3">
        <Input name="name" placeholder="npr. Acme Studio" autoFocus />
        {state?.error ? (
          <p className="text-sm text-red-600">{state.error}</p>
        ) : null}
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Kreiram…" : "Napravi studio"}
        </Button>
      </form>
    </main>
  );
}
```

- [ ] **Step 4: `(app)` layout gate**

```tsx
// src/app/(app)/layout.tsx
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { getOrgForUser } from "@/lib/org";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  // Gate is enforced here; the onboarding route itself must not loop, so it
  // reads org state directly and renders the form when org is absent.
  return children;
}
```

Napomena: da se izbegne petlja, layout radi samo session-proveru; redirekcija „ima org → /dashboard" je u `onboarding/page.tsx` (Step 5), a „nema org → /onboarding" u `dashboard/page.tsx` (Task 6).

- [ ] **Step 5: Onboarding server page (org-check + render forme)**

```tsx
// src/app/(app)/onboarding/page.tsx
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { getOrgForUser } from "@/lib/org";
import { OnboardingForm } from "./onboarding-form";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  if (await getOrgForUser(session.user.id)) redirect("/dashboard");
  return <OnboardingForm />;
}
```

- [ ] **Step 6: Kapije**

Run: `pnpm typecheck && pnpm lint`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add "src/app/(app)/onboarding" "src/app/(app)/layout.tsx"
git commit -m "feat(app): studio onboarding form + action + gate"
```

---

### Task 6: App shell nav + dashboard skeleton (empty state + share link)

**Files:**

- Modify: `src/app/(app)/dashboard/page.tsx`
- Create: `src/app/(app)/dashboard/share-link.tsx` (client, copy-to-clipboard)

**Interfaces:**

- Consumes: `getAuth`, `getOrgForUser`, `getDb` + `briefs` (`@/features/briefs/schema`), `Card`/`Button`/`Badge`.
- Produces: dashboard koji za org iz sesije prikazuje listu briefova (empty state ako nema), sa javnim linkom `/b/[slug]` i dugmetom za kopiranje.

- [ ] **Step 1: Share-link client komponenta**

```tsx
// src/app/(app)/dashboard/share-link.tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ShareLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-2">
      <code className="rounded bg-muted px-2 py-1 text-sm">{url}</code>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={async () => {
          await navigator.clipboard.writeText(url);
          setCopied(true);
        }}
      >
        {copied ? "Kopirano" : "Kopiraj"}
      </Button>
    </div>
  );
}
```

- [ ] **Step 2: Dashboard server komponenta**

```tsx
// src/app/(app)/dashboard/page.tsx
import { desc, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getOrgForUser } from "@/lib/org";
import { briefs } from "@/features/briefs/schema";
import { SignOutButton } from "./sign-out-button";
import { ShareLink } from "./share-link";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const org = await getOrgForUser(session.user.id);
  if (!org) redirect("/onboarding");

  const rows = await getDb()
    .select()
    .from(briefs)
    .where(eq(briefs.orgId, org.id))
    .orderBy(desc(briefs.createdAt));

  const base = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
  const publicUrl = `${base}/b/${org.slug}`;

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{org.name}</h1>
        <SignOutButton />
      </div>
      <div className="mt-4">
        <ShareLink url={publicUrl} />
      </div>
      {rows.length === 0 ? (
        <div className="mt-10 rounded-lg border border-dashed p-10 text-center">
          <p className="font-medium">Još nema zahteva</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Podeli link iznad — prijave se pojavljuju ovde.
          </p>
        </div>
      ) : (
        <ul className="mt-6 space-y-2">
          {rows.map((b) => (
            <li key={b.id} className="rounded border p-3">
              {b.clientName} — {b.status}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
```

- [ ] **Step 3: Kapije + ručni prolaz toka**

Run: `pnpm typecheck && pnpm lint && pnpm test`
Expected: PASS. Zatim `pnpm dev`: signup → /onboarding → ime studija → /dashboard sa empty state i javnim linkom; ponovni ulaz vodi pravo na /dashboard.

- [ ] **Step 4: Commit**

```bash
git add "src/app/(app)/dashboard"
git commit -m "feat(app): dashboard skeleton with empty state + public share link"
```

---

## Napomena o commit-u

`CLAUDE.md` i harness pravilo: commit tek kad vlasnik traži, i vlasnik čita svaki diff pre merge-a. Commit koraci gore su ritam; u izvršenju se pauzira na pregled diff-a, ne commit-uje automatski bez odobrenja.

## Ostaje van ovog inkrementa (sledeći inkrementi / connect faza)

Brief detalj + statusi + arhiva (ink. 2), javni intake formular i upis (ink. 3), AI strukturiranje (ink. 4), plan gating + paywall (ink. 5), pravi eksterni ključevi + Sentry + Vercel deploy (connect faza).
