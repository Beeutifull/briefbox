import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";

// Server-side auth config. Secret comes from BETTER_AUTH_SECRET, base URL
// from BETTER_AUTH_URL (see .env.example). Sessions are DB-backed (default).
// Google OAuth and password-reset email land in the next step.

// Lazy singleton (same pattern as lib/db): building the app must never
// require runtime secrets, so nothing here runs at module load.
let _auth: ReturnType<typeof createAuth> | null = null;

function createAuth() {
  return betterAuth({
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      // Our tables are plural (users, sessions, accounts, verifications).
      usePlural: true,
      schema,
    }),
    emailAndPassword: {
      enabled: true,
    },
  });
}

export function getAuth() {
  _auth ??= createAuth();
  return _auth;
}
