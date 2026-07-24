import { notFound } from "next/navigation";
import { getOrgBySlug } from "@/lib/org";
import { IntakeForm } from "./intake-form";

export const dynamic = "force-dynamic";

export default async function IntakePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const org = await getOrgBySlug(slug);
  if (!org) notFound();

  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-2xl font-semibold">{org.name}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Pošalji zahtev — javićemo se sa strukturiranim briefom.
      </p>
      <IntakeForm slug={slug} />
    </main>
  );
}
