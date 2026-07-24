import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { AppHeader } from "./app-header";

// Always per-user — never prerendered.
export const dynamic = "force-dynamic";

// Session gate only. Org-presence redirects live in the routes that need
// them (onboarding/page.tsx redirects "has org -> /dashboard"; dashboard
// redirects "no org -> /onboarding") so this layout can never loop.
export default async function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) redirect("/login");
  return (
    <>
      <AppHeader />
      {children}
    </>
  );
}
