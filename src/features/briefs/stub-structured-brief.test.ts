import { describe, expect, it } from "vitest";
import { stubStructuredBrief } from "@/features/briefs/stub-structured-brief";
import type { StructureBriefInput } from "@/features/briefs/schema";

const base: StructureBriefInput = {
  clientName: "Ana",
  rawRequest: "Treba mi novi sajt.",
};

describe("stubStructuredBrief", () => {
  it("deterministički: isti ulaz daje identičan izlaz", () => {
    expect(stubStructuredBrief(base)).toEqual(stubStructuredBrief(base));
  });

  it("scope je prva rečenica unosa", () => {
    const out = stubStructuredBrief({
      ...base,
      rawRequest: "Redizajn logotipa. Treba i vizit karta.",
    });
    expect(out.scope).toBe("Redizajn logotipa.");
  });

  it("izvlači deliverables iz nabrajanja", () => {
    const out = stubStructuredBrief({
      ...base,
      rawRequest: "- Logo\n- Vizit karta\n- Memorandum",
    });
    expect(out.deliverables).toEqual(["Logo", "Vizit karta", "Memorandum"]);
  });

  it("bez roka i budžeta: postavlja oba otvorena pitanja", () => {
    const out = stubStructuredBrief(base);
    expect(out.openQuestions).toContain("Koji je željeni rok?");
    expect(out.openQuestions).toContain("Koliki je okvirni budžet?");
    expect(out.deadline).toBeNull();
    expect(out.budget).toBeNull();
  });

  it("sa rokom i budžetom: prosleđuje ih i nema tih pitanja", () => {
    const out = stubStructuredBrief({
      ...base,
      deadline: "2026-09-01",
      budget: "2000 EUR",
    });
    expect(out.deadline).toBe("2026-09-01");
    expect(out.budget).toBe("2000 EUR");
    expect(out.openQuestions).toEqual([]);
  });

  it("procena raste sa brojem deliverables", () => {
    expect(stubStructuredBrief(base).sizeEstimate).toBe("S");
    const many = stubStructuredBrief({
      ...base,
      rawRequest: "- a\n- b\n- c\n- d\n- e",
    });
    expect(many.sizeEstimate).toBe("L");
  });

  it("nikad ne baca na praznom unosu i vraća validan objekat", () => {
    const out = stubStructuredBrief({ clientName: "", rawRequest: "" });
    expect(out.scope.length).toBeGreaterThan(0);
    expect(out.deliverables.length).toBeGreaterThan(0);
  });
});
