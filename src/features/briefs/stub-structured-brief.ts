import type {
  StructureBriefInput,
  StructuredBrief,
} from "@/features/briefs/schema";

/**
 * Deterministički izvodi strukturu briefa iz sirovog unosa — bez ijednog
 * AI poziva. Koristi se kad je AI_MODE=stub (default), pa demo/review ne
 * troši tokene. Nikad ne baca: uvek vrati validan StructuredBrief.
 */
export function stubStructuredBrief(input: StructureBriefInput): StructuredBrief {
  const raw = input.rawRequest.trim();

  // scope = prva rečenica (do . ! ? ili novog reda), fallback ako je prazno
  const firstSentence = raw.split(/(?<=[.!?])\s+|\n+/)[0]?.trim() ?? "";
  const scope = firstSentence.length > 0 ? firstSentence : "Opis posla nije unet.";

  // deliverables = očišćene stavke iz nabrajanja/redova; fallback na scope
  const items = raw
    .split(/\n+/)
    .map((line) => line.replace(/^[\s\-*•\d.)]+/, "").trim())
    .filter((line) => line.length > 0);
  const deliverables = items.length > 1 ? items : [scope];

  const openQuestions: string[] = [];
  if (!input.deadline) openQuestions.push("Koji je željeni rok?");
  if (!input.budget) openQuestions.push("Koliki je okvirni budžet?");

  const sizeEstimate: StructuredBrief["sizeEstimate"] =
    deliverables.length >= 5 || raw.length > 600
      ? "L"
      : deliverables.length >= 2 || raw.length > 200
        ? "M"
        : "S";

  return {
    scope,
    deliverables,
    deadline: input.deadline ?? null,
    budget: input.budget ?? null,
    openQuestions,
    sizeEstimate,
  };
}
