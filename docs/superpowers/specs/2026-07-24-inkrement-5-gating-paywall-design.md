# Dizajn — Inkrement 5: plan gating + paywall + demo-upgrade

Datum: 2026-07-24

## Cilj

Free plan ima limit od 5 briefova mesečno; preko limita briefovi su „zaključani"
iza paywall-a (lead se čuva, ne gubi). Vlasnik vidi paywall i može da pređe na
Pro („demo-upgrade" stub — bez pravog plaćanja) čime se sve otključava. Vidljiv
monetizacijski tok za Loom before/after.

## Opseg (odobreno)

U ink. 5: plan lookup, gating/zaključavanje logika, paywall ekran + banner,
demo-upgrade stub, seed sa vidljivim paywall-om.

Van opsega: pravi Stripe (Checkout, webhooks, customer portal) → connect faza
(kritičan modul; `// TODO(connect)` na mestu upgrade-a); AI predlog odgovora
klijentu (Pro-only) → kasniji inkrement.

## Kritičnost

Plan gating je na CLAUDE.md listi kritičnih modula — **TDD obavezan** za gating
logiku; autorizacija (org iz sesije) na svakoj mutaciji i proveri zaključanosti.

## 1. Plan lookup + demo upgrade (lib/billing/plan.ts, GENERIČNO)

```ts
type Plan = "free" | "pro";
getSubscriptionPlan(orgId: string): Promise<Plan>   // čita subscriptions.plan; default "free" ako red fali
setPlan(orgId: string, plan: Plan): Promise<void>   // demo-upgrade stub; osvežava updatedAt
```

- `setPlan` je demo stub — postavlja plan bez plaćanja. Komentar
  `// TODO(connect): zameniti pravim Stripe Checkout + webhook (verifikacija + idempotencija)`.
- `lib/billing/` je GENERIČNO — ne uvozi `features/`. `subscriptions` je generična
  tabela (lib/db/schema).

## 2. Gating logika (features/briefs/gating.ts, DOMENSKO, TDD)

```ts
export const FREE_MONTHLY_LIMIT = 5;

/** Čista funkcija: id-jevi zaključanih briefova. Pro → prazan skup.
 *  Free → briefovi (tekućeg meseca) sortirani po createdAt asc; zaključani su
 *  oni od indeksa `limit` naviše (6. i dalje). */
lockedBriefIds(
  monthBriefs: { id: string; createdAt: Date }[],
  plan: Plan,
  limit: number,
): Set<string>
```

- **Čista funkcija — TDD, CI-safe** (bez DB): pro → prazan; free ispod limita →
  prazan; free iznad → tačni id-jevi; stabilan sort po createdAt.
- `isBriefLocked(briefId, orgId): Promise<boolean>` — dohvati plan; ako pro → false;
  dohvati id-jeve briefova org-a u TEKUĆEM kalendarskom mesecu (createdAt asc);
  ako `briefId` nije u tom skupu (stariji mesec) → false; inače njegov index ≥ limit.
- Gejtuje se samo tekući mesec; briefovi iz prethodnih meseci su otključani.

## 3. Detalj stranica `/dashboard/[id]`

- Posle `getBriefForOrg` (autorizacija), ako `isBriefLocked(id, org.id)` → prikaži
  **paywall ekran** umesto sirovo/strukturirano: naslov („Zahtev preko free
  limita"), objašnjenje, i dugme „Upgrade na Pro" (poziva `upgradeToProAction`).
  Status/arhiva/restructure akcije se ne prikazuju za zaključan brief.

## 4. Lista (dashboard)

- Izračunaj `lockedBriefIds` za prikazane briefove (plan + tekući mesec).
- Zaključani: lokot ikonica (lucide `Lock`) uz stavku; klik i dalje vodi na
  detalj (koji prikaže paywall).
- Ako ima zaključanih: **paywall banner** na vrhu („N zahteva zaključano ovog
  meseca — Upgrade na Pro za neograničeno") sa dugmetom.

## 5. Demo-upgrade akcija

- `upgradeToProAction()` (`"use server"`): org iz sesije (`requireOrg` obrazac) →
  `setPlan(org.id, "pro")` → `revalidatePath("/dashboard")` (+ detalj). Nema
  plaćanja. Org se izvodi iz sesije — nikad sa klijenta.
- Dugme je na paywall ekranu (detalj) i banneru (lista).

## 6. Seed

- Ažurirati demo nalog: **7 briefova sa createdAt u tekućem mesecu** (ostaju na
  free planu) → 2 zaključana → paywall vidljiv odmah. Reset-safe ostaje.

## 7. Testovi

- `lockedBriefIds` — čista, **TDD**, CI-safe: pro (prazan), free ispod limita
  (prazan), free tačno na limitu (prazan), free iznad (id-jevi 6+), sort po
  createdAt stabilan.
- `getSubscriptionPlan` / `setPlan` — integracioni (skipIf, org-scoped):
  default free, setPlan→pro se čita nazad.
- `isBriefLocked` — integracioni: free iznad limita → true za 6.+; pro → false;
  stariji mesec → false; tuđi org (autorizacija se izvodi iz orgId parametra).

## Granice repoa

- `lib/billing/plan.ts` → GENERIČNO (ne uvozi features/).
- `features/briefs/gating.ts`, paywall UI, `upgradeToProAction` → DOMENSKO
  (features sme lib). `gating.ts` sme `lib/billing`.

## Definicija gotovog (ink. 5)

- Free org sa >5 briefova ovog meseca: 6.+ zaključani (lokot u listi, paywall na
  detalju); banner prikazan.
- „Upgrade na Pro" (demo stub) postavi plan=pro → sve otključano, paywall nestaje.
- `lockedBriefIds` TDD-pokriven; integracioni testovi za plan/lock rade lokalno.
- `tsc --noEmit`, `eslint .`, `vitest run` zeleni; `next build` prolazi.
- Seed pokazuje paywall (7 briefova na free).
