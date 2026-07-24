import { and, desc, eq, isNotNull, isNull } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getAuth } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getOrgForUser } from "@/lib/org";
import { briefs } from "@/features/briefs/schema";
import { statusLabel } from "@/features/briefs/status";
import { getLockInfo } from "@/features/briefs/gating";
import { SignOutButton } from "./sign-out-button";
import { ShareLink } from "./share-link";
import { upgradeToProAction } from "./actions";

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

  const { lockedIds } = await getLockInfo(org.id);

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

      {lockedIds.size > 0 ? (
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
      ) : null}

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
                <span className="flex items-center gap-2">
                  {lockedIds.has(b.id) ? (
                    <Lock
                      className="h-4 w-4 text-muted-foreground"
                      aria-label="Zaključano"
                    />
                  ) : null}
                  <Badge>{statusLabel(b.status)}</Badge>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
