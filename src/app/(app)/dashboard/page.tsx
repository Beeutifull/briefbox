import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { SignOutButton } from "./sign-out-button";

// Always per-user — never prerendered.
export const dynamic = "force-dynamic";

// Authoritative session check (DB-backed) — the proxy only does an
// optimistic cookie check. `headers()` comes first so the dynamic bail-out
// happens before auth (and its DB client) initializes.
export default async function DashboardPage() {
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) {
    redirect("/login");
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <SignOutButton />
      </div>
      <p className="mt-4 text-sm text-gray-600">
        Signed in as {session.user.email}
      </p>
    </main>
  );
}
