import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { getOrgForUser } from "@/lib/org";
import { OnboardingForm } from "./onboarding-form";

// Always per-user — never prerendered.
export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) redirect("/login");
  if (await getOrgForUser(session.user.id)) redirect("/dashboard");
  return <OnboardingForm />;
}
