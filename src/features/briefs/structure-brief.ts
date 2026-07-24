import { aiMode } from "@/lib/ai/mode";
import { runStructuredCompletion } from "@/lib/ai/client";
import { stubStructuredBrief } from "@/features/briefs/stub-structured-brief";
import {
  STRUCTURED_BRIEF_TOOL,
  structuredBriefSchema,
} from "@/features/briefs/structured-brief-schema";
import type {
  StructureBriefInput,
  StructuredBrief,
} from "@/features/briefs/schema";

const MODEL = "claude-sonnet-5"; // SPEC F2: Sonnet
const TIMEOUT_MS = 15000;

function buildPrompt(input: StructureBriefInput): string {
  const parts = [
    `Klijent: ${input.clientName}`,
    `Zahtev:\n${input.rawRequest}`,
  ];
  if (input.deadline) parts.push(`Navedeni rok: ${input.deadline}`);
  if (input.budget) parts.push(`Navedeni budžet: ${input.budget}`);
  parts.push(
    "Izvedi uredan, strukturiran brief. Ako rok ili budžet nedostaju, dodaj ih u otvorena pitanja.",
  );
  return parts.join("\n\n");
}

/**
 * Jedini ulaz za F2 strukturiranje. Stub mod (default) → deterministički stub,
 * nula poziva. Live mod → Claude (Sonnet) strict tool use; na BILO koji neuspeh
 * (timeout/API/nema tool_use/malformed) → fallback na stub. Nikad ne baca.
 */
export async function structureBrief(
  input: StructureBriefInput,
): Promise<StructuredBrief> {
  if (aiMode() === "stub") {
    return stubStructuredBrief(input);
  }
  try {
    const raw = await runStructuredCompletion({
      system:
        "Ti si asistent koji pretvara haotične zahteve klijenata u uredne briefove za frilensere.",
      userPrompt: buildPrompt(input),
      tool: STRUCTURED_BRIEF_TOOL,
      model: MODEL,
      timeoutMs: TIMEOUT_MS,
    });
    return structuredBriefSchema.parse(raw);
  } catch {
    return stubStructuredBrief(input);
  }
}
