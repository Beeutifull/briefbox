import type { briefStatus } from "@/features/briefs/schema";

/** Vrednosti moraju odgovarati `briefStatus` pgEnum-u iz schema.ts. */
export type BriefStatus = (typeof briefStatus.enumValues)[number];

// `as const satisfies` čuva tuple tip (za z.enum) I proverava u compile-time
// da su sve vrednosti validni BriefStatus (usklađenost sa enum-om).
export const BRIEF_STATUSES = [
  "new",
  "negotiating",
  "accepted",
  "rejected",
] as const satisfies readonly BriefStatus[];

const LABELS: Record<BriefStatus, string> = {
  new: "Novo",
  negotiating: "Pregovori",
  accepted: "Prihvaćeno",
  rejected: "Odbijeno",
};

/** Srpska labela za status; enum vrednost ostaje engleska u bazi. */
export function statusLabel(status: BriefStatus): string {
  return LABELS[status];
}
