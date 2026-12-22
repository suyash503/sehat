// Reads a prescription photo with Claude and returns the details as JSON.
//
// Two things keep the output trustworthy:
// 1. Structured outputs: the model must answer in exactly the shape of
//    ScanSchema below, so the app never receives half-formed text.
// 2. The prompt says: copy only what is written, and list anything unclear
//    instead of guessing. The app then shows it to a person to check.
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';

export const MODEL = process.env.SCAN_MODEL ?? 'claude-opus-5-5';

export const ScanSchema = z.object({
  doctor: z.string().describe('Doctor name as written, or empty string'),
  hospital: z.string().describe('Hospital or clinic name, or empty string'),
  date: z.string().nullable().describe('Prescription date as YYYY-MM-DD, or null if not readable'),
  reason: z.string().describe('Diagnosis or complaint if written, or empty string'),
  medicines: z.array(
    z.object({
      name: z.string(),
      dose: z.string().describe('Strength or amount, e.g. "500 mg" or "1 tablet"; empty if not written'),
      morning: z.boolean(),
      afternoon: z.boolean(),
      night: z.boolean(),
      food: z.enum(['before', 'after', 'any']),
      days: z.number().int().nullable().describe('Number of days to take it, or null if not written / ongoing'),
    }),
  ),
  unclear: z.array(z.string()).describe('Short notes on anything that could not be read confidently'),
});

export type ScanResult = z.infer<typeof ScanSchema>;

const SYSTEM = `You read photographs of Indian doctors' prescriptions (often handwritten) and copy out what they say.

Rules:
- Copy only what is written. Never add a medicine, dose or instruction that is not on the slip.
- If a word or number is hard to read, give your best reading AND add a short note to "unclear"
  (for example: "2nd medicine name may be Amlodipine or Amlodac"). If you cannot read it at all, leave it out and say so in "unclear".
- Brand names stay as written (e.g. "Glycomet GP 1"); don't swap in a generic name.

Common shorthand on Indian prescriptions:
- "1-0-1" = morning, afternoon, night (1 = take, 0 = skip). "1-1-1" = all three. "0-0-1" = night only.
- OD = once a day (morning unless stated), BD/BID = twice (morning and night), TDS/TID = three times,
  QID = four times (mark morning, afternoon and night), HS = at bedtime (night), SOS/PRN = only when needed (no times marked).
- AC / "before food" / "khane se pehle" = before. PC / "after food" / "khane ke baad" = after. Otherwise "any".
- "x 5d", "x 5 days", "5/7" = 5 days. "x 1 month" = 30 days. "x 2/52" = 14 days. "cont." or no duration = null.
- Dates are usually day-month-year (22/12/26 = 2026-12-22).

If the image is not a prescription, return empty fields, no medicines, and explain in "unclear".`;

let client: Anthropic | null = null;
export function getClient() {
  // Created on first use so the server can start (and say what's missing) without credentials.
  client ??= new Anthropic();
  return client;
}

export class ScanRefusedError extends Error {}

export async function readPrescription(imageBase64: string, mediaType: 'image/jpeg' | 'image/png' | 'image/webp'): Promise<ScanResult> {
  const response = await getClient().beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    // If the main model declines, the API retries on a fallback model in the same call.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: {
      effort: 'medium',
      format: betaZodOutputFormat(ScanSchema),
    },
    system: SYSTEM,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: mediaType, data: imageBase64 } },
          { type: 'text', text: 'Read this prescription.' },
        ],
      },
    ],
  });

  // Always check why the model stopped before trusting the content.
  if (response.stop_reason === 'refusal') {
    throw new ScanRefusedError('The image could not be read. Please type the medicines in.');
  }
  if (response.stop_reason === 'max_tokens' || !response.parsed_output) {
    throw new Error('The reading came back incomplete. Try again, or type the medicines in.');
  }
  return response.parsed_output;
}
