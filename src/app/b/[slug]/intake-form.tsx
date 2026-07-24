"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { submitIntakeAction, type IntakeState } from "./actions";

export function IntakeForm({ slug }: { slug: string }) {
  const action = submitIntakeAction.bind(null, slug);
  const [state, formAction, pending] = useActionState<IntakeState, FormData>(
    action,
    null,
  );

  if (state && "success" in state) {
    return (
      <div className="mt-6 rounded-lg border p-6 text-center">
        <p className="font-medium">Hvala — primili smo tvoj zahtev.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Javićemo se uskoro.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="mt-6 space-y-3">
      <Input name="clientName" placeholder="Tvoje ime" autoComplete="name" />
      <Input
        name="clientEmail"
        type="email"
        placeholder="Email"
        autoComplete="email"
      />
      <textarea
        name="rawRequest"
        placeholder="Opiši posao: šta ti treba, obim, rok, budžet…"
        rows={6}
        className="w-full rounded-md border px-3 py-2 text-sm"
      />
      <Input name="deadline" placeholder="Rok (opciono)" />
      <Input name="budget" placeholder="Budžet (opciono)" />
      {/* Honeypot: skriveno od ljudi, botovi ga popunjavaju.
          Nestandardan naziv (ne "company"/"organization") da autofill
          menadžeri slučajno ne popune polje legitimnom korisniku. */}
      <input
        name="hp_field"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute left-[-9999px] h-0 w-0 opacity-0"
      />
      {state && "error" in state ? (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Šaljem…" : "Pošalji zahtev"}
      </Button>
    </form>
  );
}
