# Dizajn — Inkrement 3: javni intake `/b/[slug]`

Datum: 2026-07-24

## Cilj

Klijent (bez naloga) otvara javni link studija `/b/[slug]`, popunjava zahtev,
šalje ga; brief se čuva u org-u tog studija, odmah se strukturira (stub, nula
tokena) i pojavljuje u dashboardu freelancera. Gasi se 404 na dashboard share
link-u.

Uklapa se u „AI rescue" demo: ovo je ulazna tačka before/after toka koji hrani Loom.

## Opseg (odobreno)

U ink. 3: `getOrgBySlug` helper, ruta `/b/[slug]`, intake forma, Zod validacija,
honeypot, kreiranje briefa + `structureBrief(stub)`, inline potvrda.

Van opsega (drugi inkrementi / connect faza): rate limiting (Upstash), email
obaveštenje vlasniku (Resend), AI **live** poziv (ink. 4). Rate-limit se svesno
izostavlja — honeypot je jedina zaštita u demou; pravi rate-limit stiže u connect
fazi (jasno komentarisan TODO na mestu poziva).

## 1. `getOrgBySlug` (lib/org.ts, GENERIČNO)

```ts
getOrgBySlug(slug: string): Promise<{ id: string; name: string; slug: string } | null>
```

Vraća org po slug-u (SQL WHERE `orgs.slug = slug`), inače `null`. Isti oblik
povratne vrednosti kao `getOrgForUser`. Koristi ruta (prikaz) i server action
(kome org da veže brief).

## 2. Ruta `/b/[slug]/page.tsx` (server component, BEZ auth)

- `params: Promise<{ slug: string }>`; `getOrgBySlug(slug)`; `null` → `notFound()`.
- Prikaz: ime studija + intake forma. Javna ruta — nema sesije, nema org iz
  sesije. Dinamički render (slug varira); nije prerender-ovana.
- Forma dobija `slug` (ili org ime) da ga prosledi akciji preko bind-a.

## 3. Intake forma (client, `useActionState`)

Polja (name atributi): `clientName`, `clientEmail`, `rawRequest` (obavezni),
`deadline`, `budget` (opcioni, slobodan tekst), i honeypot `company` (skriveno,
`aria-hidden`, `tabIndex=-1`, van ekrana). Posle uspeha: inline potvrda
(„Hvala — primili smo zahtev, javićemo se.") umesto forme. Greška: `role="alert"`.

## 4. Zod šema (features/intake/schema.ts, čista, unit-testabilna)

```ts
type IntakeInput = {
  clientName: string;   // trim, 1..120
  clientEmail: string;  // email, <=200
  rawRequest: string;   // trim, 1..5000
  deadline?: string;    // opcioni, <=200
  budget?: string;      // opcioni, <=200
};
```

Honeypot (`company`) se validira odvojeno: mora biti prazan. Prazni opcioni
stringovi se normalizuju u `undefined`/`null`. Šema NE zna za DB — samo oblik
ulaza.

## 5. Server action `submitIntakeAction` (features/intake + tanki app omotač)

`submitIntakeAction(slug, prevState, formData)` (slug bound iz servera):

1. Honeypot: ako je `company` neprazan → **tiho vrati uspeh bez kreiranja**
   (ne odaj botu da je detektovan).
2. Zod validacija ostalih polja; neuspeh → `{ error: "..." }`.
3. `getOrgBySlug(slug)`; `null` → `{ error: "..." }` (link ne postoji).
4. Kreira brief: `status = "new"`, polja iz forme, `structured =
   structureBrief({ clientName, rawRequest, deadline, budget })` (AI_MODE=stub →
   nula tokena; ink. 4 live daje pravu strukturu istim pozivom).
5. Vrati `{ success: true }`.
6. **Rate-limit izostavljen** — `// TODO(connect): Upstash rate limit po IP/slug`
   na vrhu akcije.

Kreiranje briefa je domenska operacija; logika u `features/intake` sme da
importuje `features/briefs` (schema + `structureBrief`). Nikad se org ne uzima
sa klijenta — izvodi se iz `slug`-a na serveru preko `getOrgBySlug`.

## 6. Testovi (Vitest)

- Zod šema (čisto, CI-safe): validan ulaz prolazi; nedostajući/predugački
  clientName/rawRequest padaju; nevalidan email pada; opcioni prazni →
  normalizovani; honeypot neprazan → prepoznat.
- Integracioni (skipIf `!DATABASE_URL`, lokalno protiv `briefbox-test-pg`):
  kreiranje intake briefa napravi brief u datom org-u sa `structured` popunjenim
  i `status="new"`; nepostojeći slug → nema kreiranja / greška. Cleanup preko
  cascade (kao ink. 2 integracioni testovi).

## Granice repoa

- `getOrgBySlug` → GENERIČNO (lib/org).
- Intake validacija/action/forma → DOMENSKO (features/intake, app `/b/[slug]`).
- `features/intake` sme `features/briefs` i `lib/`; `lib/` ne sme `features/`.

## Definicija gotovog (ink. 3)

- `/b/<postojeći-slug>` prikazuje formu; `/b/<nepostojeći>` → 404.
- Slanje validne forme kreira brief (strukturiran stub-om) koji se vidi u
  dashboardu vlasnika; inline potvrda prikazana.
- Nevalidna polja → jasne greške; honeypot neprazan → tiho odbijen.
- `tsc --noEmit`, `eslint .`, `vitest run` zeleni; `next build` prolazi.
