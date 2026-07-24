import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getAuth } from "@/lib/auth";
import { getOrgForUser } from "@/lib/org";
import { getBriefForOrg } from "@/features/briefs/queries";
import { BRIEF_STATUSES, statusLabel } from "@/features/briefs/status";
import { getLockInfo } from "@/features/briefs/gating";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  restructureBriefAction,
  toggleArchiveAction,
  updateStatusAction,
} from "./actions";
import { upgradeToProAction } from "../actions";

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

  const { lockedIds } = await getLockInfo(org.id);
  const isLocked = lockedIds.has(brief.id);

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

      {isLocked ? (
        <section className="mt-6 rounded-lg border p-8 text-center">
          <h2 className="text-lg font-semibold">Zahtev je preko free limita</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Dostigao si 5 zahteva ovog meseca. Pređi na Pro da otvoriš ovaj i
            sve buduće zahteve — neograničeno.
          </p>
          <form action={upgradeToProAction} className="mt-4">
            <Button type="submit">Upgrade na Pro</Button>
          </form>
        </section>
      ) : (
        <>
          {/* Sirovo vs strukturirano */}
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <section className="rounded-lg border p-4">
              <h2 className="text-sm font-medium text-muted-foreground">
                Sirovo
              </h2>
              <p className="mt-2 whitespace-pre-wrap text-sm">
                {brief.rawRequest}
              </p>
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

            <form
              action={toggleArchiveAction.bind(null, brief.id, !isArchived)}
            >
              <Button type="submit" variant="outline">
                {isArchived ? "Vrati iz arhive" : "Arhiviraj"}
              </Button>
            </form>

            <form action={restructureBriefAction.bind(null, brief.id)}>
              <Button type="submit" variant="outline">
                Strukturiraj ponovo
              </Button>
            </form>
          </div>
        </>
      )}
    </main>
  );
}
