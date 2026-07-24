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
