import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

// Učitaj .env.local u process.env (za DB integracione testove). CI nema
// .env.local → DB testovi se preskaču preko `describe.skipIf(!DATABASE_URL)`.
const envPath = resolve(process.cwd(), ".env.local");
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    const key = match?.[1];
    const value = match?.[2];
    if (
      key !== undefined &&
      value !== undefined &&
      process.env[key] === undefined
    ) {
      process.env[key] = value.replace(/^["']|["']$/g, "");
    }
  }
}
