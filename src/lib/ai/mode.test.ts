import { afterEach, describe, expect, it } from "vitest";
import { aiMode } from "@/lib/ai/mode";

describe("aiMode", () => {
  const original = process.env.AI_MODE;
  afterEach(() => {
    if (original === undefined) delete process.env.AI_MODE;
    else process.env.AI_MODE = original;
  });

  it("default je 'stub' kad env nije postavljen", () => {
    delete process.env.AI_MODE;
    expect(aiMode()).toBe("stub");
  });

  it("prazan string tretira kao 'stub'", () => {
    process.env.AI_MODE = "";
    expect(aiMode()).toBe("stub");
  });

  it("vraća 'stub' i 'live' za validne vrednosti", () => {
    process.env.AI_MODE = "stub";
    expect(aiMode()).toBe("stub");
    process.env.AI_MODE = "live";
    expect(aiMode()).toBe("live");
  });

  it("baca na nevalidnu vrednost (fail-fast, sprečava tihi live)", () => {
    process.env.AI_MODE = "on";
    expect(() => aiMode()).toThrow(/AI_MODE/);
  });
});
