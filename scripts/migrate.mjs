// Produkcione migracije preko drizzle programskog migratora (ne drizzle-kit,
// koji je devDep i nije u standalone build-u). Pokreće se u entrypoint-u pre
// server.js. Idempotentno — drizzle prati već primenjene migracije.
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL nije postavljen — migracije preskočene.");
  process.exit(1);
}

const sql = postgres(url, { max: 1 });
try {
  await migrate(drizzle(sql), { migrationsFolder: "./drizzle" });
  console.log("Migracije primenjene.");
} catch (err) {
  console.error("Migracije pale:", err);
  process.exit(1);
} finally {
  await sql.end();
}
