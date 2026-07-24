import type {
  StructureBriefInput,
  StructuredBrief,
} from "@/features/briefs/schema";

/** Uklanja vodeći list-marker (nabrajanje) sa reda; čuva sadržajne brojeve. */
function stripListMarker(line: string): string {
  return line.replace(/^\s*(?:[-*•]\s*|\d+[.)]\s+)/, "").trim();
}

/**
 * Deterministički izvodi strukturu briefa iz sirovog unosa — bez ijednog
 * AI poziva. Koristi se kad je AI_MODE=stub (default), pa demo/review ne
 * troši tokene. Nikad ne baca: uvek vrati validan StructuredBrief.
 */
export function stubStructuredBrief(
  input: StructureBriefInput,
): StructuredBrief {
  const raw = input.rawRequest.trim();

  // scope = prva rečenica (do . ! ? ili novog reda), fallback ako je prazno
  const firstSentence = stripListMarker(
    raw.split(/(?<=[.!?])\s+|\n+/)[0]?.trim() ?? "",
  );
  const scope =
    firstSentence.length > 0 ? firstSentence : "Opis posla nije unet.";

  // deliverables = očišćene stavke iz nabrajanja/redova; fallback na scope
  const items = raw
    .split(/\n+/)
    .map((line) => stripListMarker(line))
    .filter((line) => line.length > 0);
  const deliverables = items.length > 1 ? items : [scope];

  const deadline = input.deadline?.trim() ? input.deadline : null;
  const budget = input.budget?.trim() ? input.budget : null;

  const openQuestions: string[] = [];
  if (!deadline) openQuestions.push("Koji je željeni rok?");
  if (!budget) openQuestions.push("Koliki je okvirni budžet?");

  const sizeEstimate: StructuredBrief["sizeEstimate"] =
    deliverables.length >= 5 || raw.length > 600
      ? "L"
      : deliverables.length >= 2 || raw.length > 200
        ? "M"
        : "S";

  return {
    scope,
    deliverables,
    deadline,
    budget,
    openQuestions,
    sizeEstimate,
  };
}
