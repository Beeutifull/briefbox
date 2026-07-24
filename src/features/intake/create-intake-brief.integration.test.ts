import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { orgs } from "@/lib/db/schema";
import { briefs } from "@/features/briefs/schema";
import { createIntakeBrief } from "@/features/intake/create-intake-brief";
import type { IntakeInput } from "@/features/intake/schema";

describe.skipIf(!process.env.DATABASE_URL)(
  "createIntakeBrief (integration)",
  () => {
    // getDb() u beforeAll (ne u describe body) — describe body se izvršava i za
    // skipIf-preskočen suite, pa bi getDb() bacio "DATABASE_URL not set" na CI.
    let db: ReturnType<typeof getDb>;
    const slug = "intake-itest-" + process.pid;
    let orgId = "";

    const input: IntakeInput = {
      clientName: "Marko",
      clientEmail: "marko@primer.rs",
      rawRequest: "- Logo\n- Vizit karta",
      deadline: "kraj avgusta",
      budget: null,
    };

    beforeAll(async () => {
      db = getDb();
      const [o] = await db
        .insert(orgs)
        .values({ name: "Intake Test", slug })
        .returning({ id: orgs.id });
      if (!o) throw new Error("seed org failed");
      orgId = o.id;
    });

    afterAll(async () => {
      await db.delete(orgs).where(eq(orgs.id, orgId));
    });

    it("kreira strukturiran brief za postojeći slug", async () => {
      expect(await createIntakeBrief(slug, input)).toBe(true);
      const [b] = await db
        .select()
        .from(briefs)
        .where(eq(briefs.orgId, orgId))
        .orderBy(desc(briefs.createdAt))
        .limit(1);
      expect(b?.clientName).toBe("Marko");
      expect(b?.status).toBe("new");
      expect(b?.structured).not.toBeNull();
      expect(b?.structured?.deliverables.length).toBeGreaterThan(0);
    });

    it("vraća false za nepostojeći slug (ništa ne kreira)", async () => {
      expect(await createIntakeBrief("nema-slug-xyz", input)).toBe(false);
    });
  },
);
