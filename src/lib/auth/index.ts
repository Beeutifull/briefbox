import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";

// Server-side auth config. Secret comes from BETTER_AUTH_SECRET, base URL
// from BETTER_AUTH_URL (see .env.example). Sessions are DB-backed (default).
// Google OAuth and password-reset email land in the next step.

export const auth = betterAuth({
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
