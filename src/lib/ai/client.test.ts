import { afterEach, describe, expect, it, vi } from "vitest";

// Mock @anthropic-ai/sdk: default export je klasa čija instanca ima messages.create.
const createMock = vi.fn();
vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    messages = { create: createMock };
  },
}));

import { runStructuredCompletion } from "@/lib/ai/client";

const params = {
  system: "sys",
  userPrompt: "user",
  tool: { name: "t", description: "d", inputSchema: { type: "object" } },
  model: "claude-sonnet-5",
  timeoutMs: 1000,
};

describe("runStructuredCompletion", () => {
  afterEach(() => createMock.mockReset());

  it("vraća tool_use.input kad odgovor sadrži tool_use blok", async () => {
    createMock.mockResolvedValue({
      content: [{ type: "tool_use", name: "t", input: { scope: "x" } }],
    });
    await expect(runStructuredCompletion(params)).resolves.toEqual({ scope: "x" });
  });

  it("baca kad nema tool_use bloka", async () => {
    createMock.mockResolvedValue({ content: [{ type: "text", text: "nema" }] });
    await expect(runStructuredCompletion(params)).rejects.toThrow(/tool_use/);
  });

  it("propušta grešku poziva (npr. timeout)", async () => {
    createMock.mockRejectedValue(new Error("timeout"));
    await expect(runStructuredCompletion(params)).rejects.toThrow(/timeout/);
  });
});
