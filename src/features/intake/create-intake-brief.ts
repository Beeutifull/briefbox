import { getDb } from "@/lib/db";
import { getOrgBySlug } from "@/lib/org";
import { briefs } from "@/features/briefs/schema";
import { structureBrief } from "@/features/briefs/structure-brief";
import type { IntakeInput } from "@/features/intake/schema";

/**
 * Prima javni zahtev: veže brief za org (po slug-u), odmah ga strukturira
 * (AI_MODE=stub → nula tokena). Vraća false ako slug ne postoji.
 */
export async function createIntakeBrief(
  slug: string,
  input: IntakeInput,
): Promise<boolean> {
  const org = await getOrgBySlug(slug);
  if (!org) return false;

  const structured = await structureBrief({
    clientName: input.clientName,
    rawRequest: input.rawRequest,
    deadline: input.deadline,
    budget: input.budget,
  });

  await getDb().insert(briefs).values({
    orgId: org.id,
    status: "new",
    clientName: input.clientName,
    clientEmail: input.clientEmail,
    rawRequest: input.rawRequest,
    structured,
  });
  return true;
}
