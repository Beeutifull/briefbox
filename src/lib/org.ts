import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { memberships, orgs, subscriptions } from "@/lib/db/schema";
import { slugify } from "@/lib/slug";
import { resolveUniqueSlug } from "@/lib/unique-slug";

export async function getOrgForUser(
  userId: string,
): Promise<{ id: string; name: string; slug: string } | null> {
  const rows = await getDb()
    .select({ id: orgs.id, name: orgs.name, slug: orgs.slug })
    .from(memberships)
    .innerJoin(orgs, eq(memberships.orgId, orgs.id))
    .where(eq(memberships.userId, userId))
    .limit(1);
  return rows[0] ?? null;
}

/** Org po javnom slug-u (za /b/[slug]); null ako ne postoji. */
export async function getOrgBySlug(
  slug: string,
): Promise<{ id: string; name: string; slug: string } | null> {
  const rows = await getDb()
    .select({ id: orgs.id, name: orgs.name, slug: orgs.slug })
    .from(orgs)
    .where(eq(orgs.slug, slug))
    .limit(1);
  return rows[0] ?? null;
}

export async function createOrgForUser(params: {
  userId: string;
  name: string;
}): Promise<{ id: string; slug: string }> {
  const existing = await getOrgForUser(params.userId);
  if (existing) return { id: existing.id, slug: existing.slug };

  const db = getDb();
  const base = slugify(params.name);
  const slug = await resolveUniqueSlug(base, async (candidate) => {
    const hit = await db
      .select({ id: orgs.id })
      .from(orgs)
      .where(eq(orgs.slug, candidate))
      .limit(1);
    return hit.length > 0;
  });

  return db.transaction(async (tx) => {
    const [org] = await tx
      .insert(orgs)
      .values({ name: params.name, slug })
      .returning({ id: orgs.id, slug: orgs.slug });
    if (!org) {
      throw new Error("Failed to insert org");
    }
    await tx
      .insert(memberships)
      .values({ userId: params.userId, orgId: org.id, role: "owner" });
    await tx.insert(subscriptions).values({ orgId: org.id, plan: "free" });
    return { id: org.id, slug: org.slug };
  });
}
