"use server";

import { honeypotTripped, intakeSchema } from "@/features/intake/schema";
import { createIntakeBrief } from "@/features/intake/create-intake-brief";

export type IntakeState = { error: string } | { success: true } | null;

export async function submitIntakeAction(
  slug: string,
  _prev: IntakeState,
  formData: FormData,
): Promise<IntakeState> {
  // TODO(connect): Upstash rate limit po IP/slug pre obrade.

  // Honeypot: tiho "uspeh", bez kreiranja (ne odaj botu).
  if (honeypotTripped(formData.get("hp_field"))) {
    return { success: true };
  }

  const parsed = intakeSchema.safeParse({
    clientName: formData.get("clientName"),
    clientEmail: formData.get("clientEmail"),
    rawRequest: formData.get("rawRequest"),
    deadline: formData.get("deadline"),
    budget: formData.get("budget"),
  });
  if (!parsed.success) {
    return {
      error:
        "Check the fields: name, a valid email and a description are required.",
    };
  }

  try {
    const created = await createIntakeBrief(slug, parsed.data);
    if (!created) {
      return { error: "This link doesn't exist." };
    }
    return { success: true };
  } catch {
    return { error: "Something went wrong, please try again." };
  }
}
