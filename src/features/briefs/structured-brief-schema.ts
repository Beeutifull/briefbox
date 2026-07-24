import { z } from "zod";
import type { StructuredBrief } from "@/features/briefs/schema";

/** Zod validacija AI izlaza; mora odgovarati `StructuredBrief` tipu. */
export const structuredBriefSchema = z.object({
  scope: z.string(),
  deliverables: z.array(z.string()),
  deadline: z.string().nullable(),
  budget: z.string().nullable(),
  openQuestions: z.array(z.string()),
  sizeEstimate: z.enum(["S", "M", "L"]),
});

// Compile-time provera da Zod oblik === StructuredBrief (bez runtime efekta).
type _Check =
  z.infer<typeof structuredBriefSchema> extends StructuredBrief
    ? StructuredBrief extends z.infer<typeof structuredBriefSchema>
      ? true
      : never
    : never;
const _assert: _Check = true;
void _assert;

/**
 * Strict tool za structured output. `additionalProperties:false` + sva polja u
 * `required` su uslov za `strict: true`. Nullable polja preko type unije.
 */
export const STRUCTURED_BRIEF_TOOL = {
  name: "zabelezi_strukturiran_brief",
  description:
    "Zabeleži strukturiran brief izveden iz sirovog zahteva klijenta.",
  inputSchema: {
    type: "object",
    additionalProperties: false,
    properties: {
      scope: { type: "string", description: "Kratak opis obima posla." },
      deliverables: {
        type: "array",
        items: { type: "string" },
        description: "Konkretne stavke koje treba isporučiti.",
      },
      deadline: { type: ["string", "null"], description: "Rok ili null." },
      budget: { type: ["string", "null"], description: "Budžet ili null." },
      openQuestions: {
        type: "array",
        items: { type: "string" },
        description: "Pitanja za klijenta pre početka.",
      },
      sizeEstimate: {
        type: "string",
        enum: ["S", "M", "L"],
        description: "Gruba procena veličine posla.",
      },
    },
    required: [
      "scope",
      "deliverables",
      "deadline",
      "budget",
      "openQuestions",
      "sizeEstimate",
    ],
  } satisfies Record<string, unknown>,
} as const;
