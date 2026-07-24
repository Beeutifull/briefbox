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
    await expect(runStructuredCompletion(params)).resolves.toEqual({
      scope: "x",
    });
  });

  it("baca kad nema tool_use bloka", async () => {
    createMock.mockResolvedValue({ content: [{ type: "text", text: "nema" }] });
    await expect(runStructuredCompletion(params)).rejects.toThrow(/tool_use/);
  });

  it("propušta grešku poziva (npr. timeout)", async () => {
    createMock.mockRejectedValue(new Error("timeout"));
    await expect(runStructuredCompletion(params)).rejects.toThrow(/timeout/);
  });

  it("prosleđuje strict tool, forsiran tool_choice, thinking:disabled i timeout+maxRetries:0", async () => {
    createMock.mockResolvedValue({
      content: [{ type: "tool_use", name: "t", input: { scope: "x" } }],
    });
    await runStructuredCompletion(params);
    const [body, opts] = createMock.mock.calls[0] as [
      Record<string, unknown>,
      Record<string, unknown>,
    ];
    const [tool] = body.tools as Array<{ strict: boolean }>;
    expect(body.model).toBe(params.model);
    expect(tool?.strict).toBe(true);
    expect(body.tool_choice).toEqual({ type: "tool", name: params.tool.name });
    expect(body.thinking).toEqual({ type: "disabled" });
    expect(opts.timeout).toBe(params.timeoutMs);
    expect(opts.maxRetries).toBe(0);
  });
});
