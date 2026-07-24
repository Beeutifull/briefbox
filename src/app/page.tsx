import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { getAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/wordmark";

export const dynamic = "force-dynamic";

// Static hero example (no AI call) — shows "messy → structured".
const RAW_EXAMPLE = `hey, need a site for my company, we do HVAC
installs, got like 20 products, want a gallery
and a way for people to call us. not sure on
budget, we'll see. need it fairly soon, season's
starting`;

const STRUCTURED_EXAMPLE = [
  {
    label: "Scope",
    value: "Company website (HVAC) with a product gallery and contact",
  },
  {
    label: "Deliverables",
    value: "Gallery (~20 products) · Contact form · Landing",
  },
  { label: "Estimate", value: "M" },
];

export default async function Home() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (session) redirect("/dashboard");

  return (
    <div className="flex min-h-svh flex-col">
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-6">
        <Wordmark />
        <Button asChild variant="ghost" size="sm">
          <Link href="/login">Sign in</Link>
        </Button>
      </header>

      <main className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-12 px-6 py-16 lg:grid-cols-2 lg:gap-8 lg:py-24">
        {/* Left: thesis */}
        <div>
          <span className="bracket-label">For freelancers</span>
          <h1 className="mt-5 text-balance text-4xl leading-[1.05] font-medium tracking-tight sm:text-5xl">
            Messy client requests,{" "}
            <span className="text-accent-lime">clean briefs.</span>
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed font-light text-muted-foreground">
            Clients write however they want through your public link. Briefbox
            turns it into a structured brief — scope, deliverables, deadline,
            budget and open questions — ready to work from, all in one
            dashboard.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button asChild size="lg" variant="lime" className="h-11 px-6">
              <Link href="/signup">Create account</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="ghost"
              className="h-11 px-4 text-[15px]"
            >
              <Link href="/login">Sign in</Link>
            </Button>
          </div>
        </div>

        {/* Right: signature — messy → structured */}
        <div className="grid gap-3">
          <figure className="rounded-lg border border-border bg-card p-4">
            <figcaption className="mb-3">
              <span className="bracket-label !text-muted-foreground before:!border-muted-foreground after:!border-muted-foreground">
                Raw request
              </span>
            </figcaption>
            <pre className="font-mono text-[13px] leading-relaxed whitespace-pre-wrap text-muted-foreground">
              {RAW_EXAMPLE}
            </pre>
          </figure>

          <div className="flex items-center justify-center">
            <span className="flex items-center gap-1.5 font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase">
              Briefbox <ArrowRight className="size-3.5 text-accent-lime" />
            </span>
          </div>

          <figure className="rounded-lg border border-accent-lime/30 bg-card p-4 shadow-[0_0_0_1px_rgba(82,216,39,0.05),0_16px_40px_-24px_rgba(82,216,39,0.3)]">
            <figcaption className="mb-3">
              <span className="bracket-label">Structured brief</span>
            </figcaption>
            <dl className="grid gap-2.5">
              {STRUCTURED_EXAMPLE.map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-[6rem_1fr] gap-3"
                >
                  <dt className="text-xs text-muted-foreground">{row.label}</dt>
                  <dd className="text-sm">{row.value}</dd>
                </div>
              ))}
              <div className="grid grid-cols-[6rem_1fr] gap-3">
                <dt className="text-xs text-muted-foreground">Questions</dt>
                <dd className="text-sm text-muted-foreground">
                  Exact deadline? Rough budget?
                </dd>
              </div>
            </dl>
          </figure>
        </div>
      </main>
    </div>
  );
}
