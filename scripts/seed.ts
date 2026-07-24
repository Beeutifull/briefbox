import { eq } from "drizzle-orm";
import { getAuth } from "../src/lib/auth";
import { getDb } from "../src/lib/db";
import { orgs, users } from "../src/lib/db/schema";
import { briefs } from "../src/features/briefs/schema";
import { createOrgForUser } from "../src/lib/org";
import { stubStructuredBrief } from "../src/features/briefs/stub-structured-brief";
import type { BriefStatus } from "../src/features/briefs/status";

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
};

const SEED_BRIEFS: SeedBrief[] = [
  {
    clientName: "Marko Jovanović",
    clientEmail: "marko@primer.rs",
    rawRequest:
      "Treba mi redizajn sajta za malu kancelariju. Dizajn, 5 stranica, kontakt forma. Rok kraj avgusta.",
    status: "new",
  },
  {
    clientName: "Ana Petrović",
    clientEmail: "ana@primer.rs",
    rawRequest: "- Logo\n- Vizit karta\n- Memorandum\nBudžet oko 800 EUR.",
    status: "negotiating",
  },
  {
    clientName: "Nikola Ilić",
    clientEmail: "nikola@primer.rs",
    rawRequest:
      "Landing stranica za lansiranje proizvoda, sa animacijama i newsletter prijavom. Hitno, za dve nedelje.",
    status: "accepted",
  },
  {
    clientName: "Jelena Marković",
    clientEmail: "jelena@primer.rs",
    rawRequest: "Mobilna aplikacija, nisam siguran šta tačno treba.",
    status: "rejected",
  },
  {
    clientName: "Stefan Đorđević",
    clientEmail: "stefan@primer.rs",
    rawRequest:
      "3 banera za kampanju + objave za Instagram (10 objava). Budžet 500 EUR, rok 10 dana.",
    status: "accepted",
    archived: true,
  },
  {
    clientName: "Petar Kostić",
    clientEmail: "petar@primer.rs",
    rawRequest:
      "Email newsletter šablon + setup u Mailchimp-u. Budžet 300 EUR.",
    status: "new",
  },
  {
    clientName: "Milica Savić",
    clientEmail: "milica@primer.rs",
    rawRequest:
      "Prezentacija za investitore, 12 slajdova, dizajn + copywriting. Rok 3 nedelje.",
    status: "new",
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
    const structured = stubStructuredBrief({
      clientName: b.clientName,
      rawRequest: b.rawRequest,
    });
    await db.insert(briefs).values({
      orgId: org.id,
      clientName: b.clientName,
      clientEmail: b.clientEmail,
      rawRequest: b.rawRequest,
      status: b.status,
      structured,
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
