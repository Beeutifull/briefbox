import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import * as schema from "./schema";

// Only the generic schema is registered here (lib/ must not import features/).
// Domain code queries its own tables via the core builder:
//   getDb().select().from(briefs) — fully typed without registration.

// Lazy singleton so importing this module never throws at build time
// (e.g. on CI, where DATABASE_URL is absent).
let _db: ReturnType<typeof createDb> | null = null;

function createDb() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }
  return drizzle(neon(url), { schema });
}

export function getDb() {
  _db ??= createDb();
  return _db;
}
