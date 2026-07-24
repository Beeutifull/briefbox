"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getAuth } from "@/lib/auth";
import { createOrgForUser } from "@/lib/org";

const schema = z.object({ name: z.string().trim().min(2).max(60) });

export async function createStudioAction(
  _prev: { error: string } | null,
  formData: FormData,
): Promise<{ error: string } | null> {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const parsed = schema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { error: "Studio name: 2–60 characters." };

  await createOrgForUser({ userId: session.user.id, name: parsed.data.name });
  redirect("/dashboard");
}
