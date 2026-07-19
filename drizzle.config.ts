import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: ["./src/lib/db/schema.ts", "./src/features/*/schema.ts"],
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    // Only needed for commands that touch the database (migrate, push, studio);
    // `generate` works offline.
    url: process.env.DATABASE_URL ?? "",
  },
});
