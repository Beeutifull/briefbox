import { describe, expect, it } from "vitest";
import { BRIEF_STATUSES, statusLabel } from "@/features/briefs/status";

describe("brief status labele", () => {
  it("mapira sve statuse na srpske labele", () => {
    expect(statusLabel("new")).toBe("Novo");
    expect(statusLabel("negotiating")).toBe("Pregovori");
    expect(statusLabel("accepted")).toBe("Prihvaćeno");
    expect(statusLabel("rejected")).toBe("Odbijeno");
  });

  it("BRIEF_STATUSES sadrži sva 4 statusa bez duplikata", () => {
    expect(BRIEF_STATUSES).toEqual([
      "new",
      "negotiating",
      "accepted",
      "rejected",
    ]);
  });
});
