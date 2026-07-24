import { describe, expect, it } from "vitest";
import { BRIEF_STATUSES, statusLabel } from "@/features/briefs/status";

describe("brief status labele", () => {
  it("mapira sve statuse na engleske labele", () => {
    expect(statusLabel("new")).toBe("New");
    expect(statusLabel("negotiating")).toBe("Negotiating");
    expect(statusLabel("accepted")).toBe("Accepted");
    expect(statusLabel("rejected")).toBe("Rejected");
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
