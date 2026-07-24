<!-- INTERNO: sadrži cene, uslove saradnje i pravno-finansijske detalje.
     OBAVEZNO obrisati iz repoa (i istorije) pre javnog otvaranja. -->

# KONTEKST.md — biznis kontekst projekta (sažetak, jul 2026)

Ovaj repo je demo za solo servis Nemanje (frontend background, Beograd,
ex-Sportradar). Ovde je sažetak strategije da svaka sesija/saradnik razume ŠIRU
sliku bez čitanja celog istraživanja.

> **Zaokret (jul 2026, sesija 3).** Pozicioniranje je prebačeno sa generičkog
> „$15k/21 dan production-grade MVP" na **„AI rescue / poslednjih 20%"**.
> Razlog: (1) build je AI-jem komoditizovan — nema moat u brzini/kvalitetu
> kucanja; (2) generička MVP ponuda gađa kupca kome se bol i budžet ne
> poklapaju (ko ima bol nema para, ko ima para zapošljava tim); (3) rescue ugao
> hvata kupca u trenutku kad se bol i budžet POKLAPAJU, u prostoru koji još nije
> trka ka dnu. Ovo je namerni jednokratni zaokret PRE launcha; dalje se
> pozicioniranje ne prepravlja bez podataka iz stvarnog GTM-a (vidi Anti-drift).

## Biznis u jednoj rečenici

Founderu koji je MVP napravio AI alatom (Lovable/Bolt/v0/Cursor/Replit) i udario
u zid isporučujemo izlaz: aplikaciju dovodimo od „radi u demou" do „može pred
investitore i prave korisnike" — bez da on dira kod.

## Šta kupac zapravo kupuje (ISHOD, ne isporuka)

- **PRE:** prototip puca kad ga pokaže, strah da pusti prave korisnike,
  zaglavljen, ne zna šta je opasno.
- **POSLE:** radi pouzdano, sigurno, može pred investitora bez zadržavanja daha,
  odblokiran i kreće dalje.

Prodaje se olakšanje + sigurnost + kretanje napred — ne stack, ne „21 dan", ne
„TypeScript strict". Named-enemy hook: **„Vibe-coding ti da demo, ne biznis.
Poslednjih 20% je gde startapi umiru — i gde AI ne može sam sebe da završi."**

## Ponuda (od ulaza ka gore)

- **ULAZ — Audit / teardown AI aplikacije:** jeftino ili besplatno, nizak rizik
  za kupca, dokaz kompetencije, gradi poverenje iz nule → prirodno vodi u fix.
  Rešava „niko ne šalje pare strancu iz prvog kontakta".
- **CORE — Fix / hardening engagement:** popravka + osiguravanje (auth,
  plaćanja, security, deploy) do „shippable". Manji, stackabilni poslovi —
  matematika je „nakupi više gigova", ne „jedna velika prodaja". Skoup se
  zaključava pre cene (nasleđeni AI kod ume da bude teži od greenfielda).
- **UP-MARKET (kasnije, posle dokaza):** pun MVP build (bivši $15k/21 dan paket)
  i Faza 2 / retainer. NIJE vodeća ponuda; tamo se ide kad ima reputacije i
  case study-ja.
- **Pricing audit/fix: OTVORENO** — vlasnik odlučuje kad prvi razgovori pokažu
  spremnost na plaćanje (ne izmišljati brojke unapred).

Moat nije „umem da kodiram" (AI to ravna) nego **znati GDE AI kod puca** — auth,
plaćanja, security (uvid: „~45% AI koda ranjivo"). Kupac koji je AI-jem napravio
aplikaciju nije konkurencija AI-ju — on je izvor posla, jer AI ne ume da završi
ono što je počeo.

## ICP i bolovi

**Non-tech ili polutehnika founder (US/UK/EU) koji je MVP napravio AI alatom i
zaglavio pred pravim ciljem.** Precizno:

- ima prototip koji nekako radi → posvećen, prošao fazu ideje, uložio emociju;
- juri konkretan milestone: prvi plaćeni korisnici, demo za investitore, pilot
  sa klijentom;
- aplikacija puca / nesigurna / ne može preko demoa, a sam ne ume da popravi;
- ima NEŠTO para (rani prihod, mali raise, lični budžet) — bol i budžet mu se
  poklapaju baš sad: udario u zid, ali još nije digao dovoljno da zaposli tim;
- emotivno: zaglavljen, anksiozan, malo posramljen, hitno mu treba.

Bolovi: prototip koji se raspada · strah pred investitorom/korisnikom ·
sigurnosna anksioznost · zaglavljenost (ne može dalje, ne ume sam da reši).

## Go-to-market (kanal koji rešava „nemam mrežu")

ICP se **sam oglašava javno** — ne šalje se hladni mejl naslepo.

1. **Prisustvo gde bol kuka:** Lovable/Bolt Discordovi, r/nocode, r/SaaS, Indie
   Hackers, X threadovi „moja AI aplikacija se raspala". Odgovaraš, pokažeš da
   umeš da rešiš → najtoplije hladno dopiranje koje postoji.
2. **Sadržaj = motor i za kredibilitet i za lidove:** teardown serija „tipična
   AI-napravljena aplikacija ima ovih 5 opasnih rupa — evo ih zatvorenih". LinkedIn
   - X (isti artefakt, dva pakovanja). Briefbox demo/Loom se reframuje iz „gle
     kako brzo pravim" u **BEFORE/AFTER dokaz** te ekspertize.
3. **Outbound (sekundarno, kasnije):** topli/ciljani, tek kad sadržaj zagreje.
   Stara mašina (500 foundera / hladni mejl / Instantly / Apollo) je sekundarna,
   ne vodeća.

## Prodajni proces

Audit prvo (nizak rizik) → pokažeš konkretne rupe → ponuda za fix u 1-2 rečenice
→ tišina. Skoup fix-a zaključan pre cene.
Prigovori: „mogu sam sa AI" → baš si i pao jer AI ne završi poslednjih 20% ·
„skupo" → koliko te košta da ostaneš polomljen pred investitorom · „razmisliću"
→ audit nalaz + follow-up 3 dana.

## Proces gradnje

Claude Code kuca, vlasnik režira: plan → agent → kapije (TS strict, lint, test,
CI) → revizija diff-a (≤10 min) → merge. Kritični moduli (auth, plaćanja,
security) linija-po-linija. Novi razgovor po celini rada; kontinuitet čuvaju
SPEC.md + CLAUDE.md + PROGRESS.md, ne chat istorija.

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

Cilj: 10k €/mes profita. **Model prihoda po zaokretu:** više manjih audit/fix
gigova koji se nakupljaju (ne 1–2 velike isporuke mesečno) — tačan miks i
pricing OTVORENO dok prvi klijenti ne pokažu brojke. Budžet rizika < 400–500 €
(domen, inboxi, alati) za prvi ~2-mesečni test. Kill: ~8 nedelja aktivnog,
merenog GTM-a bez ijednog kvalifikovanog razgovora → menjaj pristup ili gasi
(odluka po nedeljnim signalima, ne po osećaju). Paušal (62.01, ~48k RSD/mes) se
otvara na okidač „prvi ozbiljan poziv/klijent" (7–10 dana do spremnosti); limit
6M RSD/god → knjige/DOO kasnije. US LLC / poreske egzotike: ne (srpski rezident
plaća ovde; paušal je već ~4–5% efektivno). Vlasnik trenutno u radnom odnosu:
LinkedIn tiho (lični projekat, bez „hire me") do prvog ugovora; proveriti
klauzule o dopunskom radu.

## Anti-drift pravila (najvažnija sekcija)

Test = 2 meseca / < 500 € · GTM se meri nedeljno (leading signali), ne na kraju ·
pozicioniranje se NE prepravlja bez podataka iz stvarnog GTM-a (jedan zaokret je
urađen sesije 3, sledeći tek na osnovu brojki) · nova ideja → IDEAS.md ·
definicija spremnosti = checklist, ne osećaj. Istorijski obrazac vlasnika:
entuzijazam u istraživanju, pad pri egzekuciji — svaki saradnik i svaka sesija
treba da gura ka SLANJU (prvi audit, prvi post, prvi razgovor), ne ka doterivanju
plana.
