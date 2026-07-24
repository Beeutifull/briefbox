import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import type { plan } from "@/lib/db/schema";
import { subscriptions } from "@/lib/db/schema";

export type Plan = (typeof plan.enumValues)[number];

/** Aktivan plan org-a; "free" ako subscription red ne postoji. */
export async function getSubscriptionPlan(orgId: string): Promise<Plan> {
  const rows = await getDb()
    .select({ plan: subscriptions.plan })
    .from(subscriptions)
    .where(eq(subscriptions.orgId, orgId))
    .limit(1);
  return rows[0]?.plan ?? "free";
}

/**
 * Postavlja plan org-a. DEMO stub — bez plaćanja.
 * TODO(connect): zameniti pravim Stripe Checkout + webhook (verifikacija + idempotencija).
 */
export async function setPlan(orgId: string, newPlan: Plan): Promise<void> {
  await getDb()
    .update(subscriptions)
    .set({ plan: newPlan, updatedAt: new Date() })
    .where(eq(subscriptions.orgId, orgId));
}
