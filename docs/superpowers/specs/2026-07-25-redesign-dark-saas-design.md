# Dizajn — Redizajn (moderni tamni SaaS)

Datum: 2026-07-25

## Cilj

Podići vizuelni kvalitet demoa sa golog shadcn default-a na „product-grade"
tamni SaaS (Linear/Vercel osećaj), i zameniti generički seed realnim, blago
haotičnim zahtevima — da „AI rescue" before/after bude ubedljiv pred founders.

## Opseg

Sve ključne stranice + tema/tipografija/komponente + app shell + nov seed.
Dark-only (light mode odložen). Bez izmene poslovne logike/ruta/testova —
čisto prezentacioni sloj + seed sadržaj.

## Estetika (razrada kroz frontend-design skill)

- **Dark-only**: slojeviti neutrali (ne čisto crno — više nivoa površina: app
  pozadina < kartica < uzdignuto), fini borderi, meke senke. Jedan suptilan živ
  akcenat (tačna boja bira se u frontend-design koraku).
- **Geist** font zadržan (Vercel-ov font, tačan za pravac); rad na tipografskoj
  skali, težinama, tracking-u, mernom ritmu.
- Izbegavati „AI slop" (Inter, purple-gradient na belom, generički layout).
- Dosledan radijus, spacing skala, focus stanja (a11y).

## App shell

- Konzistentan **header** preko `(app)` ruta: logo/ime studija, plan badge
  (Free/Pro), user meni (odjava). Zamenjuje trenutni goli header na dashboard-u.

## Stranice (redizajn, bez promene logike)

1. **Landing `/`** — pravi hero (poruka „haotično → uredno", CTA Napravi
   nalog/Prijavi se), suptilan vizuelni interes.
2. **Login / Signup** — čiste centrirane kartice, na-brendu.
3. **Onboarding** — ista forma, poliran izgled.
4. **Dashboard `/dashboard`** — poliranija lista (status badge sa semantičkom
   bojom, lock ikonica/stanje, paywall banner), uredan empty state, Aktivni/Arhiva
   tabovi.
5. **Detalj `/dashboard/[id]`** — „sirovo vs strukturirano" kao dve jasne kartice;
   uredne akcije (status, arhiva, restructure); poliran paywall ekran za zaključan.
6. **Javni intake `/b/[slug]`** — čist javni formular, na-brendu, poverljiv.

## Komponente

Poboljšati/dodati po potrebi (shadcn stil, kopirano u repo): card, badge
(status varijante sa bojom), button (postoji), input/textarea, label; možda
avatar, separator. Status boje: novo/pregovori/prihvaćeno/odbijeno + lock.

## Seed (nov sadržaj)

6–8 raznovrsnih, realno haotičnih zahteva (dugi, neuredni, nedostaju rok/budžet
— kako klijenti stvarno pišu), razni statusi + 1–2 arhivirana + preko limita
(paywall vidljiv). `stubStructuredBrief` ih vidno sređuje (before/after).
Reset-safe ostaje.

## Van opsega

- Light mode / theme toggle (odloženo).
- Nova poslovna logika, rute, testovi (samo prezentacija + seed).
- Prava marketing landing (before/after sekcije) — moguće kasnije.

## Verifikacija

- `pnpm typecheck && pnpm lint && pnpm format:check && pnpm test` (66 zeleno —
  redizajn ne dira logiku).
- `pnpm build` prolazi. Lokalni dev vizuelni pregled svih stranica.
- Redeploy na Coolify; korisnik gleda uživo; iteracija po potrebi.

## Definicija gotovog

- Sve ključne stranice imaju konzistentan tamni SaaS izgled (ne default shadcn).
- App shell header prisutan na (app) rutama.
- Nov seed sa ubedljivim before/after briefovima.
- Kapije zelene, build prolazi, deploy živ.
