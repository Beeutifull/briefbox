# Dizajn — Coolify deploy setup (demo, stub mod)

Datum: 2026-07-24

## Cilj

Briefbox demo deployabilan na Coolify (Hetzner), u stub modu (nula eksternih
ključeva). Docker image (Next standalone), migracije pri startu, Coolify env.

## Opseg

Docker + Next standalone build, programski migrator u entrypoint-u, .dockerignore,
Node pin, dokumentovan env. Seed ručno jednom (ne u deploy-u).

Van opsega: Stripe/Upstash/Resend/Anthropic (stub demo ih ne traži); auto-deploy
webhook (opciono kasnije).

## 1. next.config — standalone

`output: "standalone"` → `.next/standalone` sa `server.js` (minimalni node_modules).
`server.js` sluša `PORT`/`HOSTNAME`. `public` i `.next/static` se ručno kopiraju u runner.

## 2. Dockerfile (multi-stage, pnpm, Node 22)

- `deps`: `corepack` + `pnpm install --frozen-lockfile` (sve zavisnosti — build treba dev).
- `builder`: kopiraj deps + izvor → `pnpm build` (proizvodi `.next/standalone`).
- `runner` (slim, non-root):
  - kopiraj `.next/standalone`, `.next/static`, `public`
  - kopiraj `drizzle/` (SQL migracije) + `node_modules/drizzle-orm` + `node_modules/postgres` (za migrate.mjs; standalone tracing ih možda ne uključi jer app ne importuje migrator)
  - kopiraj `scripts/migrate.mjs`
  - `ENV PORT=3000 HOSTNAME=0.0.0.0`, `EXPOSE 3000`
  - entrypoint: `node scripts/migrate.mjs && node server.js`

## 3. scripts/migrate.mjs (programski migrator)

Čist ESM (ne tsx), koristi production deps:

```js
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL nije postavljen");
  process.exit(1);
}
const sql = postgres(url, { max: 1 });
await migrate(drizzle(sql), { migrationsFolder: "./drizzle" });
await sql.end();
console.log("Migracije primenjene.");
```

Idempotentno (drizzle prati primenjene). OK za jednu instancu (demo).

## 4. .dockerignore

`node_modules`, `.next`, `.env*`, `.superpowers`, `docs`, `drizzle/meta` nije potreban
za migrate? — `drizzle-orm/migrator` čita SQL + `meta/_journal.json`, pa `drizzle/` (uklj. meta)
MORA ostati (ne ignorisati). Ignoriši samo build/scratch/tajne.

## 5. Coolify env

`DATABASE_URL` (Coolify PG resource, interni host), `BETTER_AUTH_SECRET`
(`openssl rand -base64 32`), `BETTER_AUTH_URL` (javni URL app-a), `AI_MODE=stub`,
`PORT=3000`, `HOSTNAME=0.0.0.0`.

## 6. Seed (ručno, posle prvog deploy-a)

Seed NE u entrypoint (resetovao bi demo podatke svaki deploy). Pokreni jednom preko
Coolify exec/terminala ili API-ja: potrebni su `tsx` + `.env` sa DATABASE_URL —
pošto runner nema tsx, seed se pokreće iz builder-context-a ili lokalno protiv
produkcione baze. Odluka u planu; reset-safe je.

## Verifikacija

- `pnpm build` prolazi sa standalone.
- `docker build` lokalno uspeva; kontejner diže (`server.js` na 3000).
- Migrate skripta radi protiv PG-a (idempotentno).

## Definicija gotovog

- Docker image se builduje i pokreće lokalno.
- Na Coolify: PG resource → env → deploy → migrate → app živ na javnom URL-u.
- Seed jednom → demo nalog vidljiv.
