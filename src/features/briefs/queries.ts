import { and, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { briefs } from "@/features/briefs/schema";
import type { BriefStatus } from "@/features/briefs/status";
import type { StructuredBrief } from "@/features/briefs/schema";

export type Brief = typeof briefs.$inferSelect;

// `briefs.id` je Postgres `uuid` kolona: nevalidan format izaziva 22P02
// cast-throw u bazi (propagira kao 500), umesto očekivanog notFound().
// Nevalidan format tretiramo kao „ne postoji" pre bilo kakvog upita.
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Brief samo ako pripada datom org-u (autorizacija). Inače null. */
export async function getBriefForOrg(
  briefId: string,
  orgId: string,
): Promise<Brief | null> {
  if (!UUID_RE.test(briefId)) return null;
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
  if (!UUID_RE.test(briefId)) return false;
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
  if (!UUID_RE.test(briefId)) return false;
  const updated = await getDb()
    .update(briefs)
    .set({ archivedAt: archived ? new Date() : null, updatedAt: new Date() })
    .where(and(eq(briefs.id, briefId), eq(briefs.orgId, orgId)))
    .returning({ id: briefs.id });
  return updated.length > 0;
}

/** Upisuje AI strukturu; vraća true ako je red vlasnika ažuriran. */
export async function updateBriefStructured(
  briefId: string,
  orgId: string,
  structured: StructuredBrief,
): Promise<boolean> {
  if (!UUID_RE.test(briefId)) return false;
  const updated = await getDb()
    .update(briefs)
    .set({ structured, updatedAt: new Date() })
    .where(and(eq(briefs.id, briefId), eq(briefs.orgId, orgId)))
    .returning({ id: briefs.id });
  return updated.length > 0;
}
