<!-- INTERNO: sadrži cene, uslove saradnje i pravno-finansijske detalje.
     OBAVEZNO obrisati iz repoa (i istorije) pre javnog otvaranja. -->

# KONTEKST.md — biznis kontekst projekta (sažetak, jul 2026)

Ovaj repo je demo za "Production-Grade MVP Studio" — solo servis Nemanje
(senior frontend, Beograd, ex-Sportradar). Ovde je sažetak strategije da svaka
sesija/saradnik razume ŠIRU sliku bez čitanja celog istraživanja.

## Biznis u jednoj rečenici

Zapadnim non-tech founderima isporučujemo production-grade MVP za 21 dan po
fiksnoj ceni od $15.000 — "your prototype is your spec".

## Ponuda

- P1 Audit postojećeg proizvoda: $1.5–2.5k, 3–5 dana (ulazni proizvod)
- P2 MVP paket: $15k / 21 dan — 3 core feature-a + auth, Stripe, testovi,
  deploy, monitoring, 30 dana podrške. 50% avans / 50% isporuka.
- P3 Add-ons: S $1–1.5k · M $2–3k · L $3.5–5k, isporuka u Fazi 2 posle launcha
- P4 Faza 2 / retainer: $3–5k mesečno
- Uvek isti proizvod bez obzira šta klijent donese (ideja / skica / prototip);
  prototip služi kao spec, kod se piše iznova na našem boilerplate-u, prenose
  se samo podaci i asseti. Veliki MVP → jezgro u paket, ostalo u Fazu 2.
- Stack je deo ponude, ne predmet dogovora. Infra uvek na klijentovim nalozima
  (mi kolaboratori); klijent koji traži svoj AWS/K8s → custom ili ne.

## ICP i bolovi

Non-tech founder, US/UK/EU, tim 1–10: (a) svež pre-seed/seed, (b) bootstrapper
sa lansiranjem, (c) sam napravio AI prototip i udario u zid.
Bolovi redom: strah od bacanja novca · runway pritisak · prototip koji se
raspada · sigurnosna anksioznost (45% AI koda ranjivo) · ne ume da piše spec.

## Go-to-market

1. Assets prvo (nedelje 1–2): demo (ovaj repo) + Loom "izgrađeno za 5 dana" +
   landing (tamni hero / papir telo / zelena SAMO na CTA i ceni, grain,
   scroll reveal expo-out) + Lovable Experts + Contra profili
2. Outbound (od nedelje 3): 500 filtriranih foundera → 3 mejla / 8 dana sa
   Loomom → LinkedIn traka → 6–8 poziva/mes → 1–2 ugovora. Infra: poseban
   domen, 2 inboxa, SPF/DKIM/DMARC, Instantly warmup 14 dana, Apollo,
   bounce <3%, max 30–40/inbox/dan.
3. Inbound (kontinuirano, besplatno): 4 stuba sadržaja — dokaz rada /
   teardowni AI aplikacija / edukacija kupca / sistem iza zavese — na
   LinkedIn + X (isti artefakt, dva pakovanja); Reddit odgovori ljudima koji
   već traže pomoć. Plaćeni oglasi TEK posle case study-ja.

## Prodajni proces

Intro poziv 30 min (10 pitanja → 5 dijagnoza → ponuda u 2 rečenice → tišina)
→ predlog na 1 strani istog dana → CRISP-lite: mi popunimo mini-spec, klijent
ispravlja → kickoff Dan 1 (spec se zaključava; izmene = Faza 2) → nedeljni
demo petkom → launch dan 21 → handoff + 30 dana podrške.
Prigovori: "skupo" → agencija $40–60k/kvartal · "mogu sam sa AI" → auth,
plaćanja i security su gde AI alati padaju · "razmisliću" → predlog + follow-up 3 dana.

## Proces gradnje

Claude Code kuca, vlasnik režira: plan → agent → kapije (TS strict, lint,
test, CI) → revizija diff-a (≤10 min) → merge. Kritični moduli (auth, Stripe,
gating ≈ 20% koda) linija-po-linija. Novi razgovor po celini rada;
kontinuitet čuvaju SPEC.md + CLAUDE.md + PROGRESS.md, ne chat istorija.

## Saradnici (status jul 2026)

- LinkedIn pozicioniranje: pregovori o sprintu — uslovi: profil/formati/plan
  operativni do dana 14, težište egzekucija, strategija otvorena samo za
  argumentovano osporavanje
- Marketing na procenat: 10–15% od NAPLAĆENOG za dovedenog klijenta (+5%
  trajno na Fazu 2), atribucija: UTM + poseban Calendly link + "how did you
  hear" polje + zajednički sheet; probni period 60–90 dana; oglasni budžet
  tek posle case study-ja
- Pravilo: niko ne dobija novac unapred za obećanje klijenata

## Finansije i pravno

Cilj: 10k €/mes profita (1–2 isporuke mesečno). Budžet rizika < 400 €
(domen, inboxi, Instantly, Apollo). Kill: 8 nedelja + 500 kontakata + nula
kvalifikovanih razgovora → gasi se. Paušal (62.01, ~48k RSD/mes) se otvara
na okidač "prvi ozbiljan poziv zakazan" (7–10 dana do spremnosti); limit 6M
RSD/god → knjige/DOO kasnije. US LLC / poreske egzotike: ne (srpski rezident
plaća ovde; paušal je već ~4–5% efektivno). Vlasnik trenutno u radnom odnosu:
LinkedIn tiho (lični projekat, bez "hire me") do prvog ugovora; proveriti
klauzule o dopunskom radu.

## Anti-drift pravila (najvažnija sekcija)

Demo = 5 dana · pipeline = 1 vikend · v1 ide u pogon kakav je · ponuda i cena
se ne diraju do prvog klijenta · promene samo na nedeljnom pregledu brojki ·
nova ideja → IDEAS.md · definicija spremnosti = checklist, ne osećaj.
Istorijski obrazac vlasnika: entuzijazam u istraživanju, pad pri egzekuciji —
svaki saradnik i svaka sesija treba da gura ka SLANJU, ne ka doterivanju.
