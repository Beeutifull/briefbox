"use client";

import { useActionState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { submitIntakeAction, type IntakeState } from "./actions";

export function IntakeForm({ slug }: { slug: string }) {
  const action = submitIntakeAction.bind(null, slug);
  const [state, formAction, pending] = useActionState<IntakeState, FormData>(
    action,
    null,
  );

  if (state && "success" in state) {
    return (
      <div className="mt-6 flex flex-col items-center rounded-2xl border border-border/60 bg-card px-6 py-12 text-center">
        <span className="grid size-11 place-items-center rounded-full bg-status-accepted/10 text-status-accepted">
          <Check className="size-5" />
        </span>
        <p className="mt-4 font-medium">Primili smo tvoj zahtev.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Javićemo se uskoro na email koji si ostavio.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="mt-6 space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Input name="clientName" placeholder="Tvoje ime" autoComplete="name" />
        <Input
          name="clientEmail"
          type="email"
          placeholder="Email"
          autoComplete="email"
        />
      </div>
      <Textarea
        name="rawRequest"
        placeholder="Opiši posao svojim rečima: šta ti treba, obim, rok, budžet…"
        rows={6}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Input name="deadline" placeholder="Rok (opciono)" />
        <Input name="budget" placeholder="Budžet (opciono)" />
      </div>
      {/* Honeypot: skriveno od ljudi, botovi ga popunjavaju. Nestandardan
          naziv (ne "company"/"organization") da autofill menadžeri slučajno
          ne popune polje legitimnom korisniku. */}
      <input
        name="hp_field"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute left-[-9999px] h-0 w-0 opacity-0"
      />
      {state && "error" in state ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="h-10 w-full">
        {pending ? "Šaljem…" : "Pošalji zahtev"}
      </Button>
    </form>
  );
}
