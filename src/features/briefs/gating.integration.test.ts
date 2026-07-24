import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { orgs, subscriptions } from "@/lib/db/schema";
import { briefs } from "@/features/briefs/schema";
import { setPlan } from "@/lib/billing/plan";
import { getLockInfo } from "@/features/briefs/gating";

describe.skipIf(!process.env.DATABASE_URL)("getLockInfo (integration)", () => {
  // getDb() u beforeAll (ne u describe body) — describe body se izvršava i za
  // skipIf-preskočen suite, pa bi getDb() bacio "DATABASE_URL not set" na CI.
  let db: ReturnType<typeof getDb>;
  const slug = "lock-itest-" + process.pid;
  let orgId = "";
  const ids: string[] = [];

  beforeAll(async () => {
    db = getDb();
    const [o] = await db
      .insert(orgs)
      .values({ name: "Lock Test", slug })
      .returning({ id: orgs.id });
    if (!o) throw new Error("seed org failed");
    orgId = o.id;
    await db.insert(subscriptions).values({ orgId, plan: "free" });
    // 7 briefova, createdAt u tekućem mesecu, rastući
    const now = new Date();
    for (let i = 0; i < 7; i++) {
      const [b] = await db
        .insert(briefs)
        .values({
          orgId,
          clientName: `K${i}`,
          clientEmail: `k${i}@primer.rs`,
          rawRequest: "x",
          createdAt: new Date(now.getFullYear(), now.getMonth(), 1, 0, i),
        })
        .returning({ id: briefs.id });
      if (!b) throw new Error("seed brief failed");
      ids.push(b.id);
    }
  });

  afterAll(async () => {
    await db.delete(orgs).where(eq(orgs.id, orgId));
  });

  it("free iznad limita: 2 zaključana (6. i 7.)", async () => {
    const { lockedIds, plan } = await getLockInfo(orgId);
    expect(plan).toBe("free");
    expect(lockedIds.size).toBe(2);
    expect(lockedIds.has(ids[5]!)).toBe(true);
    expect(lockedIds.has(ids[6]!)).toBe(true);
    expect(lockedIds.has(ids[0]!)).toBe(false);
  });

  it("pro: ništa zaključano", async () => {
    await setPlan(orgId, "pro");
    const { lockedIds } = await getLockInfo(orgId);
    expect(lockedIds.size).toBe(0);
    await setPlan(orgId, "free");
  });
});
