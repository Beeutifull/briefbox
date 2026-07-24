import { describe, expect, it } from "vitest";
import { FREE_MONTHLY_LIMIT, lockedBriefIds } from "@/features/briefs/gating";

function mk(n: number) {
  // n briefova rastućih createdAt; id = "b0".."b{n-1}"
  return Array.from({ length: n }, (_, i) => ({
    id: `b${i}`,
    createdAt: new Date(2026, 6, i + 1),
  }));
}

describe("lockedBriefIds", () => {
  it("pro plan: ništa nije zaključano", () => {
    expect(lockedBriefIds(mk(9), "pro", FREE_MONTHLY_LIMIT).size).toBe(0);
  });

  it("free ispod limita: ništa zaključano", () => {
    expect(lockedBriefIds(mk(5), "free", FREE_MONTHLY_LIMIT).size).toBe(0);
  });

  it("free iznad limita: zaključani 6. i dalje (po createdAt asc)", () => {
    const locked = lockedBriefIds(mk(7), "free", FREE_MONTHLY_LIMIT);
    expect([...locked].sort()).toEqual(["b5", "b6"]);
  });

  it("sort je po createdAt, ne po ulaznom redosledu", () => {
    const shuffled = [
      { id: "late", createdAt: new Date(2026, 6, 10) },
      { id: "early", createdAt: new Date(2026, 6, 1) },
      { id: "mid", createdAt: new Date(2026, 6, 5) },
    ];
    // limit 2 → samo najkasniji zaključan
    expect([...lockedBriefIds(shuffled, "free", 2)]).toEqual(["late"]);
  });
});
