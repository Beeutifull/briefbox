import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// Plain Postgres over TCP (demo: Coolify on Hetzner; works with any provider,
// including Neon, since it's just a connection string + standard driver).
//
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
  // Low connection cap: on serverless each instance holds its own pool,
  // and the demo DB is a single small Postgres container.
  return drizzle(postgres(url, { max: 5 }), { schema });
}

export function getDb() {
  _db ??= createDb();
  return _db;
}
