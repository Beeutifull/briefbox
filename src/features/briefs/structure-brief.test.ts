import { afterEach, describe, expect, it, vi } from "vitest";
import { structureBrief } from "@/features/briefs/structure-brief";
import { stubStructuredBrief } from "@/features/briefs/stub-structured-brief";
import type { StructureBriefInput } from "@/features/briefs/schema";

vi.mock("@/lib/ai/client", () => ({ runStructuredCompletion: vi.fn() }));
import { runStructuredCompletion } from "@/lib/ai/client";
const runMock = vi.mocked(runStructuredCompletion);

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
});

describe("structureBrief live grana", () => {
  const original = process.env.AI_MODE;
  const input = { clientName: "Ana", rawRequest: "Treba mi sajt." };

  afterEach(() => {
    if (original === undefined) delete process.env.AI_MODE;
    else process.env.AI_MODE = original;
    runMock.mockReset();
  });

  it("vraća validiran AI izlaz kad je uspešan", async () => {
    process.env.AI_MODE = "live";
    const ai = {
      scope: "Sajt",
      deliverables: ["Dizajn"],
      deadline: null,
      budget: null,
      openQuestions: [],
      sizeEstimate: "M",
    };
    runMock.mockResolvedValue(ai);
    await expect(structureBrief(input)).resolves.toEqual(ai);
  });

  it("fallback na stub kad AI poziv baci", async () => {
    process.env.AI_MODE = "live";
    runMock.mockRejectedValue(new Error("timeout"));
    await expect(structureBrief(input)).resolves.toEqual(
      stubStructuredBrief(input),
    );
  });

  it("fallback na stub kad je AI izlaz malformed", async () => {
    process.env.AI_MODE = "live";
    runMock.mockResolvedValue({ scope: "nema ostalo" });
    await expect(structureBrief(input)).resolves.toEqual(
      stubStructuredBrief(input),
    );
  });
});
