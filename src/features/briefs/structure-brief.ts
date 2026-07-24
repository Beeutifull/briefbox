import { aiMode } from "@/lib/ai/mode";
import { stubStructuredBrief } from "@/features/briefs/stub-structured-brief";
import type {
  StructureBriefInput,
  StructuredBrief,
} from "@/features/briefs/schema";

/**
 * Jedini ulaz za F2 strukturiranje. U stub modu (default) vraća
 * deterministički izvedenu strukturu bez ijednog poziva. Live grana (pravi
 * Claude poziv preko lib/ai) stiže u ink. 4.
 */
export async function structureBrief(
  input: StructureBriefInput,
): Promise<StructuredBrief> {
  if (aiMode() === "stub") {
    return stubStructuredBrief(input);
  }
  throw new Error("AI_MODE=live nije još implementiran (live wrapper — ink. 4).");
}
