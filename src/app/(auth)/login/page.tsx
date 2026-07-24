"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { authClient } from "@/lib/auth/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const loginSchema = z.object({
  email: z.email("Unesi ispravan email"),
  password: z.string().min(8, "Najmanje 8 karaktera"),
});

type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(values: LoginValues) {
    setServerError(null);
    const { error } = await authClient.signIn.email(values);
    if (error) {
      setServerError(error.message ?? "Prijava nije uspela");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-sm flex-col justify-center px-4">
      <Link href="/" className="mb-8 flex items-center gap-2.5">
        <span className="grid size-6 place-items-center rounded-md bg-accent-amber text-[13px] font-bold text-accent-amber-foreground">
          B
        </span>
        <span className="font-semibold tracking-tight">Briefbox</span>
      </Link>

      <div className="rounded-2xl border border-border/60 bg-card p-6">
        <h1 className="text-xl font-semibold tracking-tight">Prijava</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Nastavi na svoj dashboard.
        </p>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="mt-6 flex flex-col gap-4"
          noValidate
        >
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">Email</span>
            <Input type="email" autoComplete="email" {...register("email")} />
            {errors.email && (
              <span className="text-sm text-destructive">
                {errors.email.message}
              </span>
            )}
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">Lozinka</span>
            <Input
              type="password"
              autoComplete="current-password"
              {...register("password")}
            />
            {errors.password && (
              <span className="text-sm text-destructive">
                {errors.password.message}
              </span>
            )}
          </label>
          {serverError && (
            <p role="alert" className="text-sm text-destructive">
              {serverError}
            </p>
          )}
          <Button
            type="submit"
            disabled={isSubmitting}
            className="mt-1 h-10 w-full"
          >
            {isSubmitting ? "Prijavljujem…" : "Prijavi se"}
          </Button>
        </form>
      </div>

      <p className="mt-5 text-center text-sm text-muted-foreground">
        Nemaš nalog?{" "}
        <Link
          href="/signup"
          className="font-medium text-foreground hover:underline"
        >
          Napravi nalog
        </Link>
      </p>
    </main>
  );
}
