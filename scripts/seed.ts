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
  // Hand-written structure — how the real AI would clean up a messy request.
  // For the demo (stub mode) we write it directly so the before/after is
  // convincing; the deterministic stub gives weaker output on free-form text.
  structured: StructuredBrief;
};

// Real, slightly messy requests — how clients actually write (lowercase, no
// punctuation, missing deadline/budget, mixed topics). 8 briefs > free limit
// 5 → 3 locked (paywall). The structure shows the AI's value.
const SEED_BRIEFS: SeedBrief[] = [
  {
    clientName: "Nolita Kitchen",
    clientEmail: "hello@nolitakitchen.com",
    rawRequest:
      "hey, we're opening a new spot downtown and need a website. something nice where you can see the food photos, the menu, hours, and online table reservations if possible. we already have a logo. not sure what all that costs, let me know. we'd want it before we open, which is in about six weeks",
    status: "new",
    structured: {
      scope:
        "Website for a new downtown restaurant — showcase the menu and online table reservations.",
      deliverables: [
        "Food photo gallery",
        "Menu page",
        "Hours and location",
        "Online table reservations",
        "Integrate existing logo",
      ],
      deadline: "Before opening (~6 weeks)",
      budget: null,
      openQuestions: [
        "What's the rough budget?",
        "Do reservations go to email or into a system (calendar)?",
        "Who provides the food photography?",
      ],
      sizeEstimate: "M",
    },
  },
  {
    clientName: "Maya (fintech startup)",
    clientEmail: "maya@getvibe.app",
    rawRequest:
      "Hi! We're building a fintech app for Gen Z and need a full brand — logo, colors, type — and then a waitlist landing page. We looked at Cash App and Mercury for inspiration but want something fresher, less corporate. Budget's flexible if the quality's there, somewhere around 2-3k. We need it for our investor pitch at the end of the month.",
    status: "negotiating",
    structured: {
      scope: "Visual identity and waitlist landing for a Gen Z fintech app.",
      deliverables: [
        "Logo",
        "Color palette and typography",
        "Basic brand guidelines",
        "Landing page with waitlist signup",
      ],
      deadline: "End of month (before investor pitch)",
      budget: "$2,000–3,000",
      openQuestions: [
        "Is the brand name already decided?",
        "Do you need the app UI too, or just brand + landing?",
      ],
      sizeEstimate: "L",
    },
  },
  {
    clientName: "Bloom Hair Studio",
    clientEmail: "bloomhairstudio@gmail.com",
    rawRequest:
      "i need someone to run my instagram, posts for the salon, maybe 12 or so a month and a few stories. paying monthly. reach out asap",
    status: "new",
    structured: {
      scope: "Monthly Instagram content management for a hair salon.",
      deliverables: ["~12 posts per month", "A few Instagram stories"],
      deadline: null,
      budget: null,
      openQuestions: [
        "What's the monthly budget?",
        "Do you provide photos or is shooting needed too?",
        "Does it include writing captions (copy)?",
      ],
      sizeEstimate: "S",
    },
  },
  {
    clientName: "Derek / Glow Skincare",
    clientEmail: "derek@glowskincare.co",
    rawRequest:
      "we have a shopify skincare store, sales are ok but the site looks dated and people say it's slow. need a redesign, better product photos, and if possible an abandoned cart email flow. urgent before the black friday season, that's our biggest one",
    status: "new",
    structured: {
      scope:
        "Redesign and speed up an existing Shopify skincare store + email flow.",
      deliverables: [
        "Redesign of key pages",
        "Site speed optimization",
        "Better product presentation",
        "Abandoned cart email flow",
      ],
      deadline: "Before the Black Friday season",
      budget: null,
      openQuestions: [
        "What's the budget?",
        "How many products/pages does the store have?",
        "Which email tool do you use (Klaviyo, Mailchimp)?",
      ],
      sizeEstimate: "M",
    },
  },
  {
    clientName: "Marcus (musician)",
    clientEmail: "marcus.wav@gmail.com",
    rawRequest:
      "yo, dropping an album in november and i need cover art, a small visual identity for the singles (there's 5) and a simple site with links to spotify and youtube. budget around $600. can you do it?",
    status: "accepted",
    structured: {
      scope:
        "Visual identity for a music release — cover, singles and a mini site.",
      deliverables: [
        "Album cover art",
        "Visuals for 5 singles",
        "Mini site with links (Spotify, YouTube)",
      ],
      deadline: "Before the album drops (November)",
      budget: "~$600",
      openQuestions: [
        "Is there an existing visual direction or references?",
        "Who provides the photos/artwork assets?",
      ],
      sizeEstimate: "M",
    },
  },
  {
    clientName: "Whitman & Cole LLP",
    clientEmail: "office@whitmancole.com",
    rawRequest:
      "Hello, we need a website built for our law firm. A serious, professional look. Sections: about us, practice areas, team, contact. Timeline and budget to be discussed, please send us a proposal.",
    status: "negotiating",
    structured: {
      scope: "Website for a law firm — serious, professional tone.",
      deliverables: ["Home", "About us", "Practice areas", "Team", "Contact"],
      deadline: null,
      budget: null,
      openQuestions: [
        "What's the budget?",
        "When does it need to be done?",
        "Who provides the copy and team photos?",
      ],
      sizeEstimate: "S",
    },
  },
  {
    clientName: "IRON HOUSE GYM",
    clientEmail: "ironhousegym@gmail.com",
    rawRequest:
      "hey i want you to do the full branding for a gym i'm opening, i have the name (IRON HOUSE GYM). need a logo, tees, entrance banners, instagram and a site with pricing and a class schedule. all in one package. how much would that be and how fast? money's not an issue if it's good",
    status: "accepted",
    archived: true,
    structured: {
      scope: "Full brand and website for a new gym (IRON HOUSE GYM).",
      deliverables: [
        "Logo",
        "T-shirt design",
        "Entrance banners",
        "Instagram visuals",
        "Website with pricing and class schedule",
      ],
      deadline: null,
      budget: null,
      openQuestions: [
        "What's the opening date (deadline)?",
        "Rough budget for the whole package?",
        "Do you want Instagram managed, or just the visuals?",
      ],
      sizeEstimate: "L",
    },
  },
  {
    clientName: "Jessica R.",
    clientEmail: "jessica.wedding@gmail.com",
    rawRequest:
      "i need wedding invitations, both digital and printed, something elegant in gold. the wedding is late september. thanks in advance",
    status: "rejected",
    structured: {
      scope: "Wedding invitation design — digital and print.",
      deliverables: [
        "Invitation design (elegant, gold accents)",
        "Digital version for sending",
        "Print-ready file",
      ],
      deadline: "Before the wedding (late September)",
      budget: null,
      openQuestions: [
        "What's the budget?",
        "How many printed copies are needed?",
        "Is there a wedding theme or motif?",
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
