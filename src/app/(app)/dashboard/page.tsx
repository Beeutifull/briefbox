import { desc, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getOrgForUser } from "@/lib/org";
import { briefs } from "@/features/briefs/schema";
import { SignOutButton } from "./sign-out-button";
import { ShareLink } from "./share-link";

// Always per-user — never prerendered.
export const dynamic = "force-dynamic";

// Authoritative session check (DB-backed) — the proxy only does an
// optimistic cookie check. `headers()` comes first so the dynamic bail-out
// happens before auth (and its DB client) initializes.
export default async function DashboardPage() {
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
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
