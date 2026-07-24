import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Lock, RotateCw } from "lucide-react";
import { getAuth } from "@/lib/auth";
import { getOrgForUser } from "@/lib/org";
import { getBriefForOrg } from "@/features/briefs/queries";
import { BRIEF_STATUSES, statusLabel } from "@/features/briefs/status";
import { StatusBadge } from "@/features/briefs/status-badge";
import { getLockInfo } from "@/features/briefs/gating";
import { Button } from "@/components/ui/button";
import {
  restructureBriefAction,
  toggleArchiveAction,
  updateStatusAction,
} from "./actions";
import { upgradeToProAction } from "../actions";

export const dynamic = "force-dynamic";

const fmtDate = (d: Date) =>
  new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);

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

  const { lockedIds } = await getLockInfo(org.id);
  const isLocked = lockedIds.has(brief.id);
  const isArchived = brief.archivedAt !== null;
  const s = brief.structured;

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back to requests
      </Link>

      <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">
              {brief.clientName}
            </h1>
            <StatusBadge status={brief.status} />
            {isArchived ? (
              <span className="rounded-full border border-border/70 bg-secondary/60 px-2 py-0.5 text-xs text-muted-foreground">
                Archived
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {brief.clientEmail} · {fmtDate(brief.createdAt)}
          </p>
        </div>
      </div>

      {isLocked ? (
        <section className="mt-8 flex flex-col items-center rounded-xl border border-accent-lime/30 bg-accent-lime/[0.05] px-6 py-14 text-center">
          <span className="grid size-11 place-items-center rounded-full bg-accent-lime/10 text-accent-lime">
            <Lock className="size-5" />
          </span>
          <h2 className="mt-4 text-lg font-semibold">
            This request is over the free limit
          </h2>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            The free plan covers 5 requests per month. Upgrade to Pro to unlock
            this and every future request — unlimited.
          </p>
          <form action={upgradeToProAction} className="mt-5">
            <Button type="submit" variant="lime">
              Upgrade to Pro
            </Button>
          </form>
        </section>
      ) : (
        <>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {/* Raw — exactly how the client typed it (monospace, signature) */}
            <section className="rounded-lg border border-border/60 bg-card p-5">
              <span className="bracket-label !text-muted-foreground before:!border-muted-foreground after:!border-muted-foreground">
                Raw request
              </span>
              <pre className="mt-4 font-mono text-[13px] leading-relaxed whitespace-pre-wrap text-muted-foreground">
                {brief.rawRequest}
              </pre>
            </section>

            {/* Structured — AI output */}
            <section className="rounded-lg border border-accent-lime/25 bg-card p-5">
              <span className="bracket-label">Structured brief</span>
              {s === null ? (
                <p className="mt-4 text-sm text-muted-foreground">
                  Not structured yet.
                </p>
              ) : (
                <dl className="mt-4 space-y-3.5 text-sm">
                  <Field label="Scope">{s.scope}</Field>
                  <Field label="Deliverables">
                    <ul className="space-y-1">
                      {s.deliverables.map((d, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="text-accent-lime">·</span>
                          {d}
                        </li>
                      ))}
                    </ul>
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Deadline">{s.deadline ?? "—"}</Field>
                    <Field label="Budget">{s.budget ?? "—"}</Field>
                  </div>
                  <Field label="Open questions">
                    {s.openQuestions.length === 0 ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      <ul className="space-y-1">
                        {s.openQuestions.map((q, i) => (
                          <li
                            key={i}
                            className="flex gap-2 text-muted-foreground"
                          >
                            <span className="text-accent-lime">?</span>
                            {q}
                          </li>
                        ))}
                      </ul>
                    )}
                  </Field>
                  <Field label="Estimate">
                    <span className="inline-flex items-center rounded-md border border-border/70 bg-secondary/60 px-2 py-0.5 font-mono text-xs font-medium">
                      {s.sizeEstimate}
                    </span>
                  </Field>
                </dl>
              )}
            </section>
          </div>

          {/* Actions */}
          <div className="mt-5 flex flex-wrap items-center gap-3 rounded-lg border border-border/60 bg-card px-4 py-3">
            <form
              action={updateStatusAction.bind(null, brief.id)}
              className="flex items-center gap-2"
            >
              <label htmlFor="status" className="text-sm text-muted-foreground">
                Status
              </label>
              <select
                id="status"
                name="status"
                defaultValue={brief.status}
                className="rounded-lg border border-input bg-background px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
              >
                {BRIEF_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {statusLabel(st)}
                  </option>
                ))}
              </select>
              <Button type="submit" size="sm" variant="secondary">
                Save
              </Button>
            </form>

            <div className="ml-auto flex items-center gap-2">
              <form action={restructureBriefAction.bind(null, brief.id)}>
                <Button type="submit" size="sm" variant="ghost">
                  <RotateCw />
                  Re-structure
                </Button>
              </form>
              <form
                action={toggleArchiveAction.bind(null, brief.id, !isArchived)}
              >
                <Button type="submit" size="sm" variant="outline">
                  {isArchived ? "Unarchive" : "Archive"}
                </Button>
              </form>
            </div>
          </div>
        </>
      )}
    </main>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1">{children}</dd>
    </div>
  );
}
