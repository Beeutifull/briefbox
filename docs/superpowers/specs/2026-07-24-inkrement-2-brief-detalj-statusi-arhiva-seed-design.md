# Dizajn — Inkrement 2: brief detalj / statusi / arhiva / seed

Datum: 2026-07-24

## Cilj

Freelancer može da otvori pojedinačan brief, vidi „sirovo vs strukturirano",
menja status, arhivira/vraća iz arhive; dashboard lista vodi na detalj i
razdvaja aktivne od arhiviranih. Seed puni kompletan demo nalog za review.

Uklapa se u pozicioniranje „AI rescue" demoa: ovo je radni ekran koji hrani
Loom (before/after), ne proizvod za prodaju.

## Opseg (odobreno)

U ink. 2: brief **detalj** stranica, promena **statusa**, **arhiva**, **seed**
kompletnog demo naloga.

Van opsega (drugi inkrementi): free-plan limit / paywall (ink. 5), AI **live**
poziv (ink. 4), javni intake `/b/[slug]` (ink. 3), AI predlog odgovora (Pro).

## 1. Schema + migracija

Dodati u `src/features/briefs/schema.ts`, tabela `briefs`:

```ts
archivedAt: timestamp("archived_at"), // null = aktivan; nezavisno od statusa
```

`archivedAt` je nezavisan od `status` enuma — prihvaćen brief se takođe može
arhivirati. Drizzle generiše novu migraciju (offline, kao dosad). Postojeći
`briefs_org_created_idx (orgId, createdAt)` ostaje dovoljan za listu; ne uvodimo
novi index u ovom inkrementu (demo obim mali).

## 2. Autorizacija (kritično)

Domenski helper u `features/briefs`:

```ts
getBriefForOrg(briefId: string, orgId: string): Promise<Brief | null>
```

Vraća brief SAMO ako `brief.orgId === orgId`, inače `null`. Svaki detalj-fetch
i svaka mutaciona akcija prolazi kroz njega. Tuđi ili nepostojeći brief →
`notFound()` (detalj) ili odbijena akcija sa greškom. Nikad ne oslanjamo se
na to da klijent šalje tačan orgId — org se izvodi iz sesije na serveru.

## 3. Detalj stranica `/dashboard/[id]`

Server component (`dynamic = "force-dynamic"`, isti auth obrazac kao dashboard):

1. sesija → `getOrgForUser` → `getBriefForOrg(params.id, org.id)`; `null` → `notFound()`
2. Prikaz:
   - klijent: ime + email
   - **sirovo vs strukturirano jedno pored drugog**: levo `rawRequest`, desno
     `structured` (scope, deliverables, rok, budžet, otvorena pitanja, procena
     S/M/L). Ako je `structured === null` → prikaži samo sirovo + napomenu
     „Još nije strukturirano".
   - meta: status (badge), datum kreiranja, oznaka „Arhivirano" ako je
     `archivedAt` postavljen
3. Akcije (žive ovde, ne na listi):
   - **Status**: dropdown/segment sa 4 vrednosti (labele srpski: novo / pregovori
     / prihvaćeno / odbijeno; enum ostaje new/negotiating/accepted/rejected)
   - **Arhiva**: dugme „Arhiviraj" (kad aktivan) / „Vrati iz arhive" (kad arhiviran)

## 4. Server actions

Domenska logika u `features/briefs`, tanki `"use server"` omotači u ruti
(`src/app/(app)/dashboard/[id]/actions.ts`). Svaka akcija: uzmi sesiju → org →
`getBriefForOrg` (autorizacija) → Zod validacija ulaza → mutacija →
`revalidatePath`.

- `updateBriefStatus(briefId, status)` — Zod enum validacija statusa; postavlja
  `status`, osvežava `updatedAt`.
- `setBriefArchived(briefId, archived: boolean)` — `archived=true` → `archivedAt = now`;
  `false` → `archivedAt = null`; osvežava `updatedAt`.

Neuspeh autorizacije → akcija baca / vraća grešku, ne menja ništa.

## 5. Lista (dashboard)

`src/app/(app)/dashboard/page.tsx`:

- Stavke postaju `Link` ka `/dashboard/[id]`; dodati status **badge**.
- Default: `archivedAt IS NULL` (samo aktivni).
- Toggle „Prikaži arhivu" preko query param `?archived=1` → prikazuje samo
  arhivirane (`archivedAt IS NOT NULL`). Link prebacuje između dva prikaza.
- Empty state ostaje za slučaj bez (aktivnih) briefova.

## 6. Seed (`npm run seed`, reset-safe)

Skripta (npr. `scripts/seed.ts`, pokrenuta preko `tsx`), koristi iste lib/
funkcije:

1. **Reset-safe**: pre kreiranja obriši postojeći demo nalog po poznatom
   email-u (user + kaskadno org/membership/subscription/briefs) i po slug-u, da
   se re-run ne duplira.
2. Kreira demo **korisnika** sa poznatim email/lozinkom preko Better Auth
   server API-ja (ne ručni hash — koristi Better Auth da hash/format budu tačni).
3. Kreira **org** (`createOrgForUser`) → dobija slug.
4. Ubaci **5-6 briefova**: razni `status` (novo/pregovori/prihvaćeno/odbijeno),
   raw tekstovi realni; `structured` popunjen preko `stubStructuredBrief` (nula
   tokena); 1-2 sa `archivedAt` postavljenim.
5. Ispiši na kraju login podatke (email/lozinka + javni URL).

Demo kredencijali i URL se drže u konstanti u skripti (ili `.env`), NE hardkodovani
tajni podaci u repo istoriji van demo naloga.

## 7. Testovi (Vitest — samo biznis logika)

- `getBriefForOrg`: vraća brief za vlasnika; vraća `null` za tuđi orgId; `null`
  za nepostojeći id. (Autorizaciona granica — najvažniji test.)
- `updateBriefStatus`: menja status vlasnikovog briefa; odbija tuđi.
- `setBriefArchived`: `true` postavlja `archivedAt`, `false` ga čisti; odbija tuđi.

DB-zavisni testovi idu protiv lokalnog PG-a (`briefbox-test-pg`), obrazac kao
ranije za `createOrgForUser` (ručna/integraciona verifikacija). Čiste jedinice
(npr. mapiranje statusa u srpske labele, definicija demo briefova) unit-testirati
bez DB-a. Seed skripta se ne unit-testira (I/O), ali njen čist deo (lista demo
briefova) može.

## Granice repoa

- Autorizacija, detalj fetch, akcije, seed brief-podaci → **DOMENSKO**
  (`features/briefs`, `app/(app)/dashboard/*`).
- Ništa u `lib/` ne sme da importuje `features/`. Seed skripta (van `lib/`)
  sme da importuje i lib/ i features/.

## Definicija gotovog (ink. 2)

- Migracija za `archivedAt` generisana i primenjena.
- Detalj stranica radi sa autorizacijom (tuđi brief → 404).
- Status i arhiva se menjaju sa detalj stranice; lista odražava promene.
- Lista razdvaja aktivne/arhivirane preko toggle-a.
- `npm run seed` napravi demo nalog na koji se može ulogovati i videti 5-6
  briefova sa strukturom, raznim statusima i arhivom.
- `tsc --noEmit`, `eslint .`, `vitest run` zeleni.
