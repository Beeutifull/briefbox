import { afterEach, describe, expect, it } from "vitest";
import { structureBrief } from "@/features/briefs/structure-brief";
import { stubStructuredBrief } from "@/features/briefs/stub-structured-brief";
import type { StructureBriefInput } from "@/features/briefs/schema";

const input: StructureBriefInput = {
  clientName: "Ana",
  rawRequest: "- Logo\n- Vizit karta",
  budget: "1500 EUR",
};

describe("structureBrief", () => {
  const original = process.env.AI_MODE;
  afterEach(() => {
    if (original === undefined) delete process.env.AI_MODE;
    else process.env.AI_MODE = original;
  });

  it("u stub modu vraća isti rezultat kao čista stub funkcija", async () => {
    process.env.AI_MODE = "stub";
    await expect(structureBrief(input)).resolves.toEqual(
      stubStructuredBrief(input),
    );
  });

  it("default (env nepostavljen) je stub", async () => {
    delete process.env.AI_MODE;
    await expect(structureBrief(input)).resolves.toEqual(
      stubStructuredBrief(input),
    );
  });

  it("u live modu baca dok live wrapper ne stigne (ink. 4)", async () => {
    process.env.AI_MODE = "live";
    await expect(structureBrief(input)).rejects.toThrow(/live/);
  });
});
