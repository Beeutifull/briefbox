import Link from "next/link";
import { headers } from "next/headers";
import { getAuth } from "@/lib/auth";
import { getOrgForUser } from "@/lib/org";
import { getSubscriptionPlan } from "@/lib/billing/plan";
import { cn } from "@/lib/utils";
import { SignOutButton } from "./dashboard/sign-out-button";

// App-shell header preko (app) ruta: wordmark, ime studija, plan, odjava.
export async function AppHeader() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  const org = session ? await getOrgForUser(session.user.id) : null;
  const plan = org ? await getSubscriptionPlan(org.id) : "free";

  return (
    <header className="sticky top-0 z-20 border-b border-border/60 bg-background/70 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <span className="grid size-6 place-items-center rounded-md bg-accent-amber text-[13px] font-bold text-accent-amber-foreground">
            B
          </span>
          <span className="font-semibold tracking-tight">Briefbox</span>
          {org ? (
            <span className="hidden text-sm text-muted-foreground sm:inline">
              {org.name}
            </span>
          ) : null}
        </Link>

        <div className="flex items-center gap-2.5">
          <span
            className={cn(
              "rounded-full border px-2.5 py-0.5 text-xs font-medium",
              plan === "pro"
                ? "border-accent-amber/40 bg-accent-amber/10 text-accent-amber"
                : "border-border/70 bg-secondary/60 text-muted-foreground",
            )}
          >
            {plan === "pro" ? "Pro" : "Free"}
          </span>
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
