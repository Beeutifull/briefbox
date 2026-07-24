import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { orgs } from "@/lib/db/schema";
import { getOrgBySlug } from "@/lib/org";

describe.skipIf(!process.env.DATABASE_URL)("getOrgBySlug (integration)", () => {
  // getDb() u beforeAll (ne u describe body) — describe body se izvršava i za
  // skipIf-preskočen suite, pa bi getDb() bacio "DATABASE_URL not set" na CI.
  let db: ReturnType<typeof getDb>;
  const slug = "orgslug-itest-" + process.pid;
  let orgId = "";

  beforeAll(async () => {
    db = getDb();
    const [o] = await db
      .insert(orgs)
      .values({ name: "Slug Test", slug })
      .returning({ id: orgs.id });
    if (!o) throw new Error("seed org failed");
    orgId = o.id;
  });

  afterAll(async () => {
    await db.delete(orgs).where(eq(orgs.id, orgId));
  });

  it("vraća org po slug-u", async () => {
    const o = await getOrgBySlug(slug);
    expect(o?.id).toBe(orgId);
    expect(o?.name).toBe("Slug Test");
  });

  it("vraća null za nepostojeći slug", async () => {
    expect(await getOrgBySlug("nema-ovaj-slug-xyz")).toBeNull();
  });
});
