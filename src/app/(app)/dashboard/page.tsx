import { and, desc, eq, isNotNull, isNull } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Lock, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getAuth } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getOrgForUser } from "@/lib/org";
import { briefs } from "@/features/briefs/schema";
import { StatusBadge } from "@/features/briefs/status-badge";
import { getLockInfo } from "@/features/briefs/gating";
import { ShareLink } from "./share-link";
import { upgradeToProAction } from "./actions";

export const dynamic = "force-dynamic";

const fmtDate = (d: Date) =>
  new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short" }).format(
    d,
  );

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
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Requests</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Client submissions from your public link.
          </p>
        </div>
        <ShareLink url={publicUrl} />
      </div>

      <div className="mt-7 flex gap-1 border-b border-border/60">
        <Tab href="/dashboard" active={!showArchived}>
          Active
        </Tab>
        <Tab href="/dashboard?archived=1" active={showArchived}>
          Archive
        </Tab>
      </div>

      {lockedIds.size > 0 ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-accent-lime/30 bg-accent-lime/[0.06] px-4 py-3.5">
          <div className="flex items-center gap-2.5 text-sm">
            <Lock className="size-4 text-accent-lime" />
            <span>
              <span className="font-medium">{lockedIds.size}</span>{" "}
              {lockedIds.size === 1 ? "request" : "requests"} locked this month
              — the free plan covers 5.
            </span>
          </div>
          <form action={upgradeToProAction}>
            <Button type="submit" variant="lime" size="sm">
              Upgrade to Pro
            </Button>
          </form>
        </div>
      ) : null}

      {rows.length === 0 ? (
        <div className="mt-6 rounded-lg border border-dashed border-border/70 px-6 py-16 text-center">
          <p className="font-medium">
            {showArchived ? "Archive is empty" : "No requests yet"}
          </p>
          {!showArchived ? (
            <p className="mx-auto mt-1.5 max-w-xs text-sm text-muted-foreground">
              Share the link above with clients — submissions show up here.
            </p>
          ) : null}
        </div>
      ) : (
        <ul className="mt-5 space-y-2">
          {rows.map((b) => {
            const locked = lockedIds.has(b.id);
            return (
              <li key={b.id}>
                <Link
                  href={`/dashboard/${b.id}`}
                  className="group flex items-center gap-4 rounded-lg border border-border/60 bg-card px-4 py-3.5 transition-colors hover:border-border hover:bg-secondary/40"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-medium">
                        {b.clientName}
                      </span>
                      {locked ? (
                        <Lock className="size-3.5 shrink-0 text-muted-foreground" />
                      ) : null}
                    </div>
                    <p className="mt-0.5 truncate text-sm text-muted-foreground">
                      {b.rawRequest}
                    </p>
                  </div>
                  <span className="hidden text-xs text-muted-foreground sm:inline">
                    {fmtDate(b.createdAt)}
                  </span>
                  <StatusBadge status={b.status} />
                  <ArrowUpRight className="size-4 text-muted-foreground/50 transition-colors group-hover:text-foreground" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}

function Tab({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors",
        active
          ? "border-accent-lime text-foreground"
          : "border-transparent text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </Link>
  );
}
