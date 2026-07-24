import { and, desc, eq, isNotNull, isNull } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { getAuth } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getOrgForUser } from "@/lib/org";
import { briefs } from "@/features/briefs/schema";
import { statusLabel } from "@/features/briefs/status";
import { SignOutButton } from "./sign-out-button";
import { ShareLink } from "./share-link";

// Always per-user — never prerendered.
export const dynamic = "force-dynamic";

// Authoritative session check (DB-backed) — the proxy only does an
// optimistic cookie check. `headers()` comes first so the dynamic bail-out
// happens before auth (and its DB client) initializes.
export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ archived?: string }>;
}) {
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) redirect("/login");

  const org = await getOrgForUser(session.user.id);
  if (!org) redirect("/onboarding");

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
