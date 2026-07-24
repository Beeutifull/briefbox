import {
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { orgs } from "@/lib/db/schema";

// Domain schema. May reference generic tables (orgs); the reverse is forbidden.

export const briefStatus = pgEnum("brief_status", [
  "new",
  "negotiating",
  "accepted",
  "rejected",
]);

/** AI output for a brief — the shape Claude is asked to return (F2). */
export type StructuredBrief = {
  scope: string;
  deliverables: string[];
  deadline: string | null;
  budget: string | null;
  openQuestions: string[];
  sizeEstimate: "S" | "M" | "L";
};

/** Ulaz za strukturiranje briefa (F2) — stub i live dele isti oblik. */
export type StructureBriefInput = {
  clientName: string;
  rawRequest: string;
  deadline?: string | null;
  budget?: string | null;
};

export const briefs = pgTable(
  "briefs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => orgs.id, { onDelete: "cascade" }),
    status: briefStatus("status").notNull().default("new"),
    clientName: text("client_name").notNull(),
    clientEmail: text("client_email").notNull(),
    // Client's original request, verbatim — shown next to the structured brief.
    rawRequest: text("raw_request").notNull(),
    // Null until AI structuring succeeds; UI falls back to rawRequest.
    structured: jsonb("structured").$type<StructuredBrief>(),
    // null = aktivan; postavljanje = arhiviran. Nezavisno od `status`.
    archivedAt: timestamp("archived_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("briefs_org_created_idx").on(t.orgId, t.createdAt)],
);
