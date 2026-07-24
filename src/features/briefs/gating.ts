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
