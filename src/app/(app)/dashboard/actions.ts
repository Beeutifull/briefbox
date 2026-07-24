"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getAuth } from "@/lib/auth";
import { getOrgForUser } from "@/lib/org";
import { setPlan } from "@/lib/billing/plan";

/** Demo-upgrade na Pro (bez plaćanja). Org iz sesije. */
export async function upgradeToProAction() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const org = await getOrgForUser(session.user.id);
  if (!org) redirect("/onboarding");
  await setPlan(org.id, "pro");
  revalidatePath("/dashboard");
}
