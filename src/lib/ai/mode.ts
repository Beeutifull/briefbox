export type AiMode = "stub" | "live";

/**
 * Bira AI mod iz env-a. Default je "stub" (nula tokena) — "live" (pravi
 * Claude poziv) je opt-in, pali se ručno samo pri snimanju/testiranju.
 * Nevalidna vrednost baca, da se live nikad ne uključi slučajno.
 */
export function aiMode(): AiMode {
  const value = process.env.AI_MODE;
  if (value === undefined || value === "" || value === "stub") return "stub";
  if (value === "live") return "live";
  throw new Error(
    `Nevalidan AI_MODE: "${value}" (očekivano "stub" ili "live")`,
  );
}
