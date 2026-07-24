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
      <div className="mt-6 flex flex-col items-center rounded-xl border border-border/60 bg-card px-6 py-12 text-center">
        <span className="grid size-11 place-items-center rounded-full bg-status-accepted/10 text-status-accepted">
          <Check className="size-5" />
        </span>
        <p className="mt-4 font-medium">We&apos;ve got your request.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          We&apos;ll get back to you soon at the email you left.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="mt-6 space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Input name="clientName" placeholder="Your name" autoComplete="name" />
        <Input
          name="clientEmail"
          type="email"
          placeholder="Email"
          autoComplete="email"
        />
      </div>
      <Textarea
        name="rawRequest"
        placeholder="Describe the work in your own words: what you need, scope, deadline, budget…"
        rows={6}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Input name="deadline" placeholder="Deadline (optional)" />
        <Input name="budget" placeholder="Budget (optional)" />
      </div>
      {/* Honeypot: hidden from humans, bots fill it. Non-standard name (not
          "company"/"organization") so autofill managers don't accidentally
          fill it for a legit user. */}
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
      <Button
        type="submit"
        variant="lime"
        disabled={pending}
        className="h-10 w-full"
      >
        {pending ? "Sending…" : "Send request"}
      </Button>
    </form>
  );
}
