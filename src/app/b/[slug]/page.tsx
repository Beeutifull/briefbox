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
    <div className="flex min-h-svh flex-col">
      <header className="mx-auto flex h-14 w-full max-w-lg items-center px-4">
        <span className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="grid size-5 place-items-center rounded bg-accent-amber text-[11px] font-bold text-accent-amber-foreground">
            B
          </span>
          Briefbox
        </span>
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-10">
        <p className="text-sm font-medium text-accent-amber">Pošalji zahtev</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          {org.name}
        </h1>
        <p className="mt-2 text-muted-foreground">
          Opiši šta ti treba — dobićeš uredan brief nazad, bez formulara od
          dvadeset polja.
        </p>
        <IntakeForm slug={slug} />
      </main>
    </div>
  );
}
