import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { inArray } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { orgs } from "@/lib/db/schema";
import { briefs } from "@/features/briefs/schema";
import {
  getBriefForOrg,
  setBriefArchived,
  updateBriefStatus,
  updateBriefStructured,
} from "@/features/briefs/queries";

// Radi samo kad je DATABASE_URL prisutan (lokalni briefbox-test-pg).
describe.skipIf(!process.env.DATABASE_URL)(
  "briefs queries (integration)",
  () => {
    // getDb() u beforeAll (ne u describe body) — describe body se izvršava i za
    // skipIf-preskočen suite, pa bi getDb() bacio "DATABASE_URL not set" na CI.
    let db: ReturnType<typeof getDb>;
    const suffix = "itest-" + process.pid;
    let orgAId = "";
    let orgBId = "";
    let briefId = "";

    beforeAll(async () => {
      db = getDb();
      const [a] = await db
        .insert(orgs)
        .values({ name: "A " + suffix, slug: "a-" + suffix })
        .returning({ id: orgs.id });
      const [b] = await db
        .insert(orgs)
        .values({ name: "B " + suffix, slug: "b-" + suffix })
        .returning({ id: orgs.id });
      if (!a || !b) throw new Error("seed orgs failed");
      orgAId = a.id;
      orgBId = b.id;
      const [brief] = await db
        .insert(briefs)
        .values({
          orgId: orgAId,
          clientName: "Test Klijent",
          clientEmail: "test@example.com",
          rawRequest: "Treba mi sajt.",
        })
        .returning({ id: briefs.id });
      if (!brief) throw new Error("seed brief failed");
      briefId = brief.id;
    });

    afterAll(async () => {
      await db.delete(orgs).where(inArray(orgs.id, [orgAId, orgBId]));
    });

    it("vraća brief vlasniku", async () => {
      const b = await getBriefForOrg(briefId, orgAId);
      expect(b?.id).toBe(briefId);
    });

    it("odbija tuđi org (autorizacija)", async () => {
      expect(await getBriefForOrg(briefId, orgBId)).toBeNull();
    });

    it("vraća null za nepostojeći brief", async () => {
      expect(
        await getBriefForOrg("00000000-0000-0000-0000-000000000000", orgAId),
      ).toBeNull();
    });

    it("updateBriefStatus menja status vlasniku, odbija tuđeg", async () => {
      expect(await updateBriefStatus(briefId, orgBId, "accepted")).toBe(false);
      expect(await updateBriefStatus(briefId, orgAId, "accepted")).toBe(true);
      const b = await getBriefForOrg(briefId, orgAId);
      expect(b?.status).toBe("accepted");
    });

    it("setBriefArchived postavlja i čisti archivedAt", async () => {
      expect(await setBriefArchived(briefId, orgAId, true)).toBe(true);
      expect(
        (await getBriefForOrg(briefId, orgAId))?.archivedAt,
      ).not.toBeNull();
      expect(await setBriefArchived(briefId, orgAId, false)).toBe(true);
      expect((await getBriefForOrg(briefId, orgAId))?.archivedAt).toBeNull();
    });

    it("updateBriefStructured menja vlasniku, odbija tuđi i nevalidan UUID", async () => {
      const s = {
        scope: "Novo",
        deliverables: ["X"],
        deadline: null,
        budget: null,
        openQuestions: [],
        sizeEstimate: "S" as const,
      };
      expect(await updateBriefStructured(briefId, orgBId, s)).toBe(false);
      expect(await updateBriefStructured("bad-uuid", orgAId, s)).toBe(false);
      expect(await updateBriefStructured(briefId, orgAId, s)).toBe(true);
      const b = await getBriefForOrg(briefId, orgAId);
      expect(b?.structured?.scope).toBe("Novo");
    });
  },
);
