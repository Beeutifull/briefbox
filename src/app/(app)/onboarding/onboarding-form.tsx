"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createStudioAction } from "./actions";

export function OnboardingForm() {
  const [state, action, pending] = useActionState(createStudioAction, null);
  return (
    <main className="mx-auto flex min-h-[70svh] w-full max-w-md flex-col justify-center px-4">
      <div className="rounded-xl border border-border/60 bg-card p-6">
        <h1 className="text-xl font-semibold tracking-tight">
          Name your studio
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          We use the name to build your public link for incoming requests.
        </p>
        <form action={action} className="mt-6 space-y-3">
          <Input name="name" placeholder="e.g. Acme Studio" autoFocus />
          {state?.error ? (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          ) : null}
          <Button type="submit" disabled={pending} className="h-10 w-full">
            {pending ? "Creating…" : "Create studio"}
          </Button>
        </form>
      </div>
    </main>
  );
}
