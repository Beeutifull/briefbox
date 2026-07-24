import { describe, expect, it } from "vitest";
import { honeypotTripped, intakeSchema } from "@/features/intake/schema";

const valid = {
  clientName: "Ana Petrović",
  clientEmail: "ana@primer.rs",
  rawRequest: "Treba mi novi sajt.",
  deadline: "",
  budget: "",
};

describe("intakeSchema", () => {
  it("prihvata validan ulaz i normalizuje prazne opcione u null", () => {
    const r = intakeSchema.safeParse(valid);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.deadline).toBeNull();
      expect(r.data.budget).toBeNull();
    }
  });

  it("odbija prazno ime i prazan opis", () => {
    expect(intakeSchema.safeParse({ ...valid, clientName: "  " }).success).toBe(
      false,
    );
    expect(intakeSchema.safeParse({ ...valid, rawRequest: "" }).success).toBe(
      false,
    );
  });

  it("odbija nevalidan email", () => {
    expect(
      intakeSchema.safeParse({ ...valid, clientEmail: "nije-email" }).success,
    ).toBe(false);
  });

  it("zadržava neprazne opcione vrednosti", () => {
    const r = intakeSchema.safeParse({
      ...valid,
      deadline: "kraj avgusta",
      budget: "2000 EUR",
    });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.deadline).toBe("kraj avgusta");
      expect(r.data.budget).toBe("2000 EUR");
    }
  });
});

describe("honeypotTripped", () => {
  it("prazno / null nije okinut", () => {
    expect(honeypotTripped("")).toBe(false);
    expect(honeypotTripped(null)).toBe(false);
    expect(honeypotTripped("   ")).toBe(false);
  });
  it("neprazna vrednost je okinuta (bot)", () => {
    expect(honeypotTripped("Acme Inc")).toBe(true);
  });
});
