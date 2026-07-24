import { z } from "zod";

// Prazan opcioni string → null (normalizacija pre upisa).
const optionalText = z
  .string()
  .max(200)
  .optional()
  .transform((v) => {
    const t = (v ?? "").trim();
    return t.length > 0 ? t : null;
  });

/** Validacija javnog intake formulara (bez honeypot polja). */
export const intakeSchema = z.object({
  clientName: z.string().trim().min(1).max(120),
  clientEmail: z.string().trim().email().max(200),
  rawRequest: z.string().trim().min(1).max(5000),
  deadline: optionalText,
  budget: optionalText,
});

export type IntakeInput = z.infer<typeof intakeSchema>;

/** Honeypot: neprazno skriveno polje = bot. */
export function honeypotTripped(company: FormDataEntryValue | null): boolean {
  return typeof company === "string" && company.trim().length > 0;
}
