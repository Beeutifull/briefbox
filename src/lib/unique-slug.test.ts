import { describe, expect, it } from "vitest";
import { resolveUniqueSlug } from "@/lib/unique-slug";

describe("resolveUniqueSlug", () => {
  it("returns base when free", async () => {
    expect(await resolveUniqueSlug("acme", async () => false)).toBe("acme");
  });
  it("appends incrementing suffix on collisions", async () => {
    const taken = new Set(["acme", "acme-2"]);
    expect(await resolveUniqueSlug("acme", async (c) => taken.has(c))).toBe(
      "acme-3",
    );
  });
});
