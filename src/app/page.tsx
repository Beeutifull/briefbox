import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";

// Proverava sesiju (dinamički); ulogovani idu pravo na dashboard.
export const dynamic = "force-dynamic";

export default async function Home() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (session) redirect("/dashboard");

  return (
    <main className="mx-auto flex min-h-svh max-w-2xl flex-col justify-center px-6 py-16">
      <p className="text-sm font-medium tracking-wide text-muted-foreground">
        Briefbox
      </p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
        Haotični zahtevi klijenata → uredni briefovi.
      </h1>
      <p className="mt-4 max-w-xl text-lg text-muted-foreground">
        Klijenti šalju zahteve kroz tvoj javni link, a Briefbox ih pretvara u
        strukturiran brief — obim, deliverables, rok, budžet i otvorena pitanja
        — spreman za rad iz jednog dashboarda.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild size="lg">
          <Link href="/signup">Napravi nalog</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/login">Prijavi se</Link>
        </Button>
      </div>
    </main>
  );
}
