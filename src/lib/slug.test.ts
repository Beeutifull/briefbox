import { describe, expect, it } from "vitest";
import { slugify } from "@/lib/slug";

describe("slugify", () => {
  it("lowercases and hyphenates spaces", () => {
    expect(slugify("Acme Studio")).toBe("acme-studio");
  });
  it("strips diacritics to ASCII", () => {
    expect(slugify("Đakovački Ćevap")).toBe("dakovacki-cevap");
  });
  it("collapses non-alphanumerics and trims hyphens", () => {
    expect(slugify("  Hello___World!!  ")).toBe("hello-world");
  });
  it("falls back to 'studio' for empty/symbol-only input", () => {
    expect(slugify("!!!")).toBe("studio");
    expect(slugify("")).toBe("studio");
  });
});
