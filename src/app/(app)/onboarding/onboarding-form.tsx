"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createStudioAction } from "./actions";

export function OnboardingForm() {
  const [state, action, pending] = useActionState(createStudioAction, null);
  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-2xl font-semibold">Nazovi svoj studio</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Ovo pravi tvoj javni link za prijem zahteva.
      </p>
      <form action={action} className="mt-6 space-y-3">
        <Input name="name" placeholder="npr. Acme Studio" autoFocus />
        {state?.error ? (
          <p role="alert" className="text-sm text-red-600">
            {state.error}
          </p>
        ) : null}
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Kreiram…" : "Napravi studio"}
        </Button>
      </form>
    </main>
  );
}
