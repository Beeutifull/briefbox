import { eq } from "drizzle-orm";
import { getAuth } from "../src/lib/auth";
import { getDb } from "../src/lib/db";
import { orgs, users } from "../src/lib/db/schema";
import { briefs } from "../src/features/briefs/schema";
import { createOrgForUser } from "../src/lib/org";
import type { StructuredBrief } from "../src/features/briefs/schema";

type BriefStatus = "new" | "negotiating" | "accepted" | "rejected";

const DEMO_EMAIL = "demo@briefbox.app";
const DEMO_PASSWORD = "demo-briefbox-2026";
const DEMO_NAME = "Demo Freelancer";
const DEMO_STUDIO = "Demo Studio";
const DEMO_SLUG = "demo-studio";

type SeedBrief = {
  clientName: string;
  clientEmail: string;
  rawRequest: string;
  status: BriefStatus;
  archived?: boolean;
  // Ručno napisana struktura — kako bi pravi AI (ink. 4 live) sredio haotičan
  // zahtev. Za demo (stub mod) upisujemo je direktno, da before/after bude
  // ubedljiv; deterministički stub na proizvoljnom tekstu daje slabiji izlaz.
  structured: StructuredBrief;
};

// Realni, blago haotični zahtevi — kako klijenti stvarno pišu (mala slova,
// bez interpunkcije, nedostaju rok/budžet, mešane teme). 8 briefova > free
// limit 5 → 3 zaključana (paywall). Struktura pokazuje AI vrednost.
const SEED_BRIEFS: SeedBrief[] = [
  {
    clientName: "Restoran Dorćol",
    clientEmail: "info@dorcolbistro.rs",
    rawRequest:
      "pozdrav, otvaramo novi restoran u centru i treba nam sajt. nesto lepo da se vide slike hrane, meni, radno vreme, i da moze rezervacija stola online ako moze. logo vec imamo. ne znam koliko to kosta sve, recite mi. hteli bismo pre otvaranja a otvaramo za mesec i po otprilike",
    status: "new",
    structured: {
      scope:
        "Sajt za novi restoran u centru — prezentacija ponude i online rezervacija stola.",
      deliverables: [
        "Galerija jela (fotografije)",
        "Meni stranica",
        "Radno vreme i lokacija",
        "Online rezervacija stola",
        "Integracija postojećeg logotipa",
      ],
      deadline: "Pre otvaranja (~6 nedelja)",
      budget: null,
      openQuestions: [
        "Koliki je okvirni budžet?",
        "Da li rezervacije idu na email ili u sistem (kalendar)?",
        "Ko obezbeđuje fotografije jela?",
      ],
      sizeEstimate: "M",
    },
  },
  {
    clientName: "Lea (fintech startup)",
    clientEmail: "lea@getvibe.app",
    rawRequest:
      "Ćao! Radimo fintech aplikaciju za mlade i treba nam kompletan brend — logo, boje, font — i onda landing za waitlist. Gledali smo Revolut i N26 za inspiraciju ali hoćemo nešto svežije, manje korporativno. Budžet je fleksibilan ako je kvalitetno, negde 2-3k. Treba nam za pitch investitorima krajem meseca.",
    status: "negotiating",
    structured: {
      scope:
        "Vizuelni identitet i landing za waitlist fintech aplikacije za mlade.",
      deliverables: [
        "Logo",
        "Paleta boja i tipografija",
        "Osnovni brand guideline",
        "Landing stranica sa waitlist prijavom",
      ],
      deadline: "Kraj meseca (pre pitch-a investitorima)",
      budget: "2.000–3.000 EUR",
      openQuestions: [
        "Da li je naziv brenda već definisan?",
        "Treba li i dizajn samog app-a ili samo brend + landing?",
      ],
      sizeEstimate: "L",
    },
  },
  {
    clientName: "Frizerski salon Milena",
    clientEmail: "salon.milena@gmail.com",
    rawRequest:
      "treba mi neko da mi sredi instagram, objave za salon, mozda 12ak komada mesecno i par prica. placam mesecno. javi se sto pre",
    status: "new",
    structured: {
      scope: "Mesečno vođenje Instagram sadržaja za frizerski salon.",
      deliverables: [
        "~12 objava mesečno",
        "Nekoliko Instagram priča (stories)",
      ],
      deadline: null,
      budget: null,
      openQuestions: [
        "Koliki je mesečni budžet?",
        "Dobijaš li fotografije od salona ili treba i snimanje?",
        "Da li uključuje pisanje opisa (copy)?",
      ],
      sizeEstimate: "S",
    },
  },
  {
    clientName: "Bojan / Kozmetika Shop",
    clientEmail: "bojan@glowshop.rs",
    rawRequest:
      "imamo shopify prodavnicu kozmetike, prodaja ide ok ali sajt izgleda zastarelo i ljudi se zale da je spor. treba redizajn, bolje slike proizvoda, i ako moze neki email flow za napustene korpe. hitno pre black friday sezone, to nam je najjace",
    status: "new",
    structured: {
      scope:
        "Redizajn i ubrzanje postojeće Shopify prodavnice kozmetike + email tok.",
      deliverables: [
        "Redizajn ključnih stranica",
        "Optimizacija brzine sajta",
        "Bolji prikaz proizvoda",
        "Email flow za napuštene korpe",
      ],
      deadline: "Pre Black Friday sezone",
      budget: null,
      openQuestions: [
        "Koliki je budžet?",
        "Koliko proizvoda/stranica ima prodavnica?",
        "Koji email alat koristite (Klaviyo, Mailchimp)?",
      ],
      sizeEstimate: "M",
    },
  },
  {
    clientName: "Miloš (muzičar)",
    clientEmail: "milos.wav@gmail.com",
    rawRequest:
      "cao, izbacujem album u novembru i treba mi cover art, mali vizuelni identitet za singlove (ima ih 5) i neki jednostavan sajt sa linkovima na spotify i youtube. budzet oko 600e. moze?",
    status: "accepted",
    structured: {
      scope:
        "Vizuelni identitet muzičkog izdanja — cover, singlovi i mini sajt.",
      deliverables: [
        "Cover art za album",
        "Vizuali za 5 singlova",
        "Mini sajt sa linkovima (Spotify, YouTube)",
      ],
      deadline: "Pre izlaska albuma (novembar)",
      budget: "~600 EUR",
      openQuestions: [
        "Postoji li već vizuelni pravac ili reference?",
        "Ko obezbeđuje fotografije/artwork materijale?",
      ],
      sizeEstimate: "M",
    },
  },
  {
    clientName: "AK Petrović & partneri",
    clientEmail: "office@akpetrovic.rs",
    rawRequest:
      "Poštovani, potrebna nam je izrada web prezentacije za advokatsku kancelariju. Ozbiljan, profesionalan izgled. Sekcije: o nama, oblasti prava, tim, kontakt. Rok i budžet po dogovoru, molimo vašu ponudu.",
    status: "negotiating",
    structured: {
      scope:
        "Web prezentacija za advokatsku kancelariju — ozbiljan, profesionalan ton.",
      deliverables: ["Početna", "O nama", "Oblasti prava", "Tim", "Kontakt"],
      deadline: null,
      budget: null,
      openQuestions: [
        "Koliki je budžet?",
        "Do kada treba da bude gotovo?",
        "Ko obezbeđuje tekstove i fotografije tima?",
      ],
      sizeEstimate: "S",
    },
  },
  {
    clientName: "BEAST GYM",
    clientEmail: "beastgym.bg@gmail.com",
    rawRequest:
      "ej hteo bih da mi uradis kompletan brending za teretanu koju otvaram, ime imam (BEAST GYM). treba logo, majice, baneri za ulaz, instagram i sajt sa cenovnikom i rasporedom treninga. sve u paketu. koliko bi to bilo i za koliko moze? pare nisu problem ako je dobro",
    status: "accepted",
    archived: true,
    structured: {
      scope: "Kompletan brend i sajt za novu teretanu (BEAST GYM).",
      deliverables: [
        "Logo",
        "Dizajn majica",
        "Baneri za ulaz",
        "Instagram vizuali",
        "Sajt sa cenovnikom i rasporedom treninga",
      ],
      deadline: null,
      budget: null,
      openQuestions: [
        "Koji je datum otvaranja (rok)?",
        "Okvirni budžet za ceo paket?",
        "Treba li i vođenje Instagrama ili samo vizuali?",
      ],
      sizeEstimate: "L",
    },
  },
  {
    clientName: "Ivana M.",
    clientEmail: "ivana.vencanje@gmail.com",
    rawRequest:
      "trebaju mi pozivnice za vencanje, i digitalne i stampane, nesto elegantno u zlatnoj boji. vencanje je krajem septembra. hvala unapred",
    status: "rejected",
    structured: {
      scope: "Dizajn pozivnica za venčanje — digitalne i za štampu.",
      deliverables: [
        "Dizajn pozivnice (elegantan, zlatni akcenti)",
        "Verzija za digitalno slanje",
        "Fajl pripremljen za štampu",
      ],
      deadline: "Pre venčanja (kraj septembra)",
      budget: null,
      openQuestions: [
        "Koliki je budžet?",
        "Koliko štampanih komada treba?",
        "Ima li tema ili motiv venčanja?",
      ],
      sizeEstimate: "S",
    },
  },
];

async function main() {
  const db = getDb();

  // Reset-safe: obriši org (cascade briše briefs/membership/subscription) i usera.
  await db.delete(orgs).where(eq(orgs.slug, DEMO_SLUG));
  await db.delete(users).where(eq(users.email, DEMO_EMAIL));

  // Kreiraj usera preko Better Auth (tačan hash/format lozinke).
  const signUp = await getAuth().api.signUpEmail({
    body: { name: DEMO_NAME, email: DEMO_EMAIL, password: DEMO_PASSWORD },
  });
  const userId = signUp.user.id;

  const org = await createOrgForUser({ userId, name: DEMO_STUDIO });

  for (const b of SEED_BRIEFS) {
    await db.insert(briefs).values({
      orgId: org.id,
      clientName: b.clientName,
      clientEmail: b.clientEmail,
      rawRequest: b.rawRequest,
      status: b.status,
      structured: b.structured,
      archivedAt: b.archived ? new Date() : null,
    });
  }

  const base = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
  console.log("Seed gotov.");
  console.log(`  Login: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
  console.log(`  Dashboard: ${base}/dashboard`);
  console.log(`  Javni link: ${base}/b/${org.slug}`);
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed pao:", err);
  process.exit(1);
});
