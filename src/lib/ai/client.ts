import Anthropic from "@anthropic-ai/sdk";

// Lazy singleton (kao lib/db/lib/auth) — import ne sme da puca na build-u
// kad ANTHROPIC_API_KEY nije postavljen (stub mod ga nikad ne poziva).
let _client: Anthropic | null = null;
function getClient(): Anthropic {
  _client ??= new Anthropic(); // čita ANTHROPIC_API_KEY iz env-a
  return _client;
}

/**
 * Generičan structured-output poziv: forsira jedan strict tool i vraća njegov
 * validiran `input` (sirov `unknown` — parsiranje/validacija oblika na pozivaocu).
 * Baca na API grešku, timeout, ili ako odgovor ne sadrži tool_use blok.
 * Domenski-neutralno (ne zna za brief).
 */
export async function runStructuredCompletion(params: {
  system: string;
  userPrompt: string;
  tool: {
    name: string;
    description: string;
    inputSchema: Record<string, unknown>;
  };
  model: string;
  timeoutMs: number;
  maxTokens?: number;
}): Promise<unknown> {
  const response = await getClient().messages.create(
    {
      model: params.model,
      max_tokens: params.maxTokens ?? 2048,
      thinking: { type: "disabled" },
      system: params.system,
      messages: [{ role: "user", content: params.userPrompt }],
      tools: [
        {
          name: params.tool.name,
          description: params.tool.description,
          input_schema: { ...params.tool.inputSchema, type: "object" },
          strict: true,
        },
      ],
      tool_choice: { type: "tool", name: params.tool.name },
    },
    { timeout: params.timeoutMs, maxRetries: 0 },
  );

  const toolUse = response.content.find((b) => b.type === "tool_use");
  if (!toolUse || toolUse.type !== "tool_use") {
    throw new Error("Odgovor ne sadrži tool_use blok");
  }
  return toolUse.input;
}
