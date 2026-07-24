import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { orgs, subscriptions } from "@/lib/db/schema";
import { getSubscriptionPlan, setPlan } from "@/lib/billing/plan";

describe.skipIf(!process.env.DATABASE_URL)("plan (integration)", () => {
  // getDb() u beforeAll (ne u describe body) — describe body se izvršava i za
  // skipIf-preskočen suite, pa bi getDb() bacio "DATABASE_URL not set" na CI.
  let db: ReturnType<typeof getDb>;
  const slug = "plan-itest-" + process.pid;
  let orgId = "";

  beforeAll(async () => {
    db = getDb();
    const [o] = await db
      .insert(orgs)
      .values({ name: "Plan Test", slug })
      .returning({ id: orgs.id });
    if (!o) throw new Error("seed org failed");
    orgId = o.id;
    await db.insert(subscriptions).values({ orgId, plan: "free" });
  });

  afterAll(async () => {
    await db.delete(orgs).where(eq(orgs.id, orgId));
  });

  it("getSubscriptionPlan vraća free po defaultu", async () => {
    expect(await getSubscriptionPlan(orgId)).toBe("free");
  });

  it("getSubscriptionPlan vraća free za org bez subscription reda", async () => {
    const [o2] = await db
      .insert(orgs)
      .values({ name: "No Sub", slug: "nosub-" + process.pid })
      .returning({ id: orgs.id });
    if (!o2) throw new Error("seed failed");
    expect(await getSubscriptionPlan(o2.id)).toBe("free");
    await db.delete(orgs).where(eq(orgs.id, o2.id));
  });

  it("setPlan prebacuje na pro i čita se nazad", async () => {
    await setPlan(orgId, "pro");
    expect(await getSubscriptionPlan(orgId)).toBe("pro");
  });
});
