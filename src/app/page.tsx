import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { getAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

// Statičan primer za hero (ne poziva AI) — pokazuje "sirovo → strukturirano".
const RAW_EXAMPLE = `hej, treba mi neki sajt za firmu, radimo klima uredjaje,
imamo 20ak proizvoda, nesto da moze galerija i da nas
pozovu. nisam siguran za budzet, videcemo. treba
relativno brzo jer krecemo sezonu`;

const STRUCTURED_EXAMPLE = [
  {
    label: "Obim",
    value: "Sajt za firmu (klima uređaji) sa galerijom i kontaktom",
  },
  {
    label: "Deliverables",
    value: "Galerija (~20 proizvoda) · Kontakt forma · Landing",
  },
  { label: "Procena", value: "M" },
];

export default async function Home() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (session) redirect("/dashboard");

  return (
    <div className="flex min-h-svh flex-col">
      <header className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-6">
        <span className="flex items-center gap-2.5">
          <span className="grid size-6 place-items-center rounded-md bg-accent-amber text-[13px] font-bold text-accent-amber-foreground">
            B
          </span>
          <span className="font-semibold tracking-tight">Briefbox</span>
        </span>
        <Button asChild variant="ghost" size="sm">
          <Link href="/login">Prijavi se</Link>
        </Button>
      </header>

      <main className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-12 px-6 py-16 lg:grid-cols-2 lg:gap-8 lg:py-24">
        {/* Levo: teza */}
        <div>
          <p className="text-sm font-medium text-accent-amber">
            Za freelancere
          </p>
          <h1 className="mt-3 text-balance text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
            Haotični zahtevi klijenata,{" "}
            <span className="text-accent-amber">uredni briefovi.</span>
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-muted-foreground">
            Klijenti pišu kako umeju kroz tvoj javni link. Briefbox to pretvara
            u strukturiran brief — obim, deliverables, rok, budžet i otvorena
            pitanja — spreman za rad iz jednog dashboarda.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button asChild size="lg" className="h-11 px-5 text-[15px]">
              <Link href="/signup">Napravi nalog</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="ghost"
              className="h-11 px-4 text-[15px]"
            >
              <Link href="/login">Prijavi se</Link>
            </Button>
          </div>
        </div>

        {/* Desno: signature — sirovo → strukturirano */}
        <div className="grid gap-3">
          <figure className="rounded-xl border border-border/70 bg-card p-4">
            <figcaption className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <span className="size-1.5 rounded-full bg-status-rejected" />
              Sirov zahtev
            </figcaption>
            <pre className="font-mono text-[13px] leading-relaxed whitespace-pre-wrap text-muted-foreground">
              {RAW_EXAMPLE}
            </pre>
          </figure>

          <div className="flex items-center justify-center">
            <span className="flex items-center gap-1.5 rounded-full border border-border/70 bg-secondary/60 px-3 py-1 text-xs text-muted-foreground">
              Briefbox <ArrowRight className="size-3.5 text-accent-amber" />
            </span>
          </div>

          <figure className="rounded-xl border border-accent-amber/30 bg-card p-4 shadow-[0_0_0_1px_rgba(235,185,74,0.04),0_16px_40px_-24px_rgba(235,185,74,0.25)]">
            <figcaption className="mb-3 flex items-center gap-2 text-xs font-medium text-accent-amber">
              <span className="size-1.5 rounded-full bg-status-accepted" />
              Strukturiran brief
            </figcaption>
            <dl className="grid gap-2.5">
              {STRUCTURED_EXAMPLE.map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-[5.5rem_1fr] gap-3"
                >
                  <dt className="text-xs text-muted-foreground">{row.label}</dt>
                  <dd className="text-sm">{row.value}</dd>
                </div>
              ))}
              <div className="grid grid-cols-[5.5rem_1fr] gap-3">
                <dt className="text-xs text-muted-foreground">Pitanja</dt>
                <dd className="text-sm text-muted-foreground">
                  Tačan rok? Okvirni budžet?
                </dd>
              </div>
            </dl>
          </figure>
        </div>
      </main>
    </div>
  );
}
