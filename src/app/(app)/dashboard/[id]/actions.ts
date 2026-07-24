"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAuth } from "@/lib/auth";
import { getOrgForUser } from "@/lib/org";
import {
  getBriefForOrg,
  setBriefArchived,
  updateBriefStatus,
  updateBriefStructured,
} from "@/features/briefs/queries";
import { BRIEF_STATUSES } from "@/features/briefs/status";
import { structureBrief } from "@/features/briefs/structure-brief";

// BRIEF_STATUSES je `as const` tuple → z.enum daje output tip BriefStatus.
const statusSchema = z.enum(BRIEF_STATUSES);

async function requireOrg() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const org = await getOrgForUser(session.user.id);
  if (!org) redirect("/onboarding");
  return org;
}

export async function updateStatusAction(briefId: string, formData: FormData) {
  const org = await requireOrg();
  const parsed = statusSchema.safeParse(formData.get("status"));
  if (!parsed.success) return;
  await updateBriefStatus(briefId, org.id, parsed.data);
  revalidatePath(`/dashboard/${briefId}`);
  revalidatePath("/dashboard");
}

export async function toggleArchiveAction(briefId: string, archived: boolean) {
  const org = await requireOrg();
  await setBriefArchived(briefId, org.id, archived);
  revalidatePath(`/dashboard/${briefId}`);
  revalidatePath("/dashboard");
}

export async function restructureBriefAction(briefId: string) {
  const org = await requireOrg();
  const brief = await getBriefForOrg(briefId, org.id);
  if (!brief) return; // tuđi/nepostojeći — ne radi ništa
  const structured = await structureBrief({
    clientName: brief.clientName,
    rawRequest: brief.rawRequest,
    deadline: null,
    budget: null,
  });
  await updateBriefStructured(briefId, org.id, structured);
  revalidatePath(`/dashboard/${briefId}`);
  revalidatePath("/dashboard");
}
