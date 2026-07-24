import { notFound } from "next/navigation";
import { getOrgBySlug } from "@/lib/org";
import { Wordmark } from "@/components/wordmark";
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
    <div className="flex min-h-svh flex-col">
      <header className="mx-auto flex h-16 w-full max-w-lg items-center px-4">
        <Wordmark className="text-[13px]" />
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-10">
        <span className="bracket-label">Send a request</span>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">
          {org.name}
        </h1>
        <p className="mt-2 text-muted-foreground">
          Describe what you need — you&apos;ll get a clean brief back, no
          twenty-field form.
        </p>
        <IntakeForm slug={slug} />
      </main>
    </div>
  );
}
