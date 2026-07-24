import { describe, expect, it } from "vitest";
import {
  STRUCTURED_BRIEF_TOOL,
  structuredBriefSchema,
} from "@/features/briefs/structured-brief-schema";

const valid = {
  scope: "Redizajn sajta",
  deliverables: ["Logo", "Header"],
  deadline: "kraj avgusta",
  budget: null,
  openQuestions: ["Koji CMS?"],
  sizeEstimate: "M",
};

describe("structuredBriefSchema", () => {
  it("prihvata validan StructuredBrief oblik", () => {
    expect(structuredBriefSchema.safeParse(valid).success).toBe(true);
  });

  it("odbija nedostajuće polje", () => {
    const { scope: _omit, ...rest } = valid;
    expect(structuredBriefSchema.safeParse(rest).success).toBe(false);
  });

  it("odbija pogrešan sizeEstimate", () => {
    expect(
      structuredBriefSchema.safeParse({ ...valid, sizeEstimate: "XL" }).success,
    ).toBe(false);
  });

  it("prihvata null za deadline/budget", () => {
    const out = structuredBriefSchema.safeParse({
      ...valid,
      deadline: null,
      budget: null,
    });
    expect(out.success).toBe(true);
  });
});

describe("STRUCTURED_BRIEF_TOOL", () => {
  it("JSON schema ima additionalProperties:false i sva polja u required (strict)", () => {
    const s = STRUCTURED_BRIEF_TOOL.inputSchema as {
      additionalProperties: boolean;
      required: string[];
    };
    expect(s.additionalProperties).toBe(false);
    expect(s.required).toEqual([
      "scope",
      "deliverables",
      "deadline",
      "budget",
      "openQuestions",
      "sizeEstimate",
    ]);
  });
});
