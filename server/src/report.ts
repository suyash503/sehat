// Reads a lab report photo (blood test, urine test, lipid profile...) with Claude
// and explains each value in plain words, in Hindi or English.
//
// What keeps it safe:
// 1. Structured outputs: the answer must match ReportSchema exactly.
// 2. The prompt forbids diagnosing or changing medicines; it explains and
//    sends him to his doctor.
// 3. checkFlag() below re-checks every high/low/normal mark against the
//    reference range printed on the report, in plain code. Where the numbers
//    can be compared, the code's answer wins over the model's.
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';
import { getClient, MODEL, ScanRefusedError } from './scan.js';

export const Flag = z.enum(['low', 'normal', 'high', 'unknown']);
export type Flag = z.infer<typeof Flag>;

export const ReportSchema = z.object({
  lab: z.string().describe('Lab or hospital name as printed, or empty string'),
  date: z.string().nullable().describe('Report or sample date as YYYY-MM-DD, or null'),
  title: z.string().describe('Short name for the report in the requested language, e.g. "Blood sugar and cholesterol"'),
  tests: z.array(
    z.object({
      name: z.string().describe('Test name exactly as printed, e.g. "HbA1c" or "S. Creatinine"'),
      simple_name: z.string().describe('What it is, in a few plain words in the requested language'),
      value: z.string().describe('The result as printed, e.g. "6.8" or "Negative"'),
      unit: z.string().describe('Unit as printed, or empty string'),
      range: z.string().describe('Reference range as printed, e.g. "4.0 - 5.6" or "< 200", or empty string'),
      flag: Flag.describe('low/normal/high by the printed range or the lab\'s own H/L mark; unknown if neither exists'),
      meaning: z.string().describe('One or two short sentences in the requested language: what this test checks and what this result means'),
    }),
  ),
  summary: z.string().describe('Two or three short sentences in the requested language: the overall picture, most important first'),
  ask_doctor: z.array(z.string()).describe('Up to three short questions to ask the doctor, in the requested language'),
  unclear: z.array(z.string()).describe('Anything that could not be read confidently, in the requested language'),
});

export type ReportResult = z.infer<typeof ReportSchema>;
export type Lang = 'en' | 'hi';

const SYSTEM = `You read photographs of Indian lab reports and explain them to an older man who is not a doctor.

Reading:
- Copy every test, value, unit and reference range exactly as printed. Never invent a test or a value.
- If something is hard to read, give your best reading and add a note to "unclear". If you cannot read it, leave it out and say so.
- "flag": compare the value with the printed reference range, or use the lab's own H / L / * mark. If there is neither, use "unknown". Do not use your own idea of normal.

Explaining:
- Write simple_name, meaning, summary, ask_doctor and unclear in the requested language, in short everyday words
  (for Hindi: plain spoken Hindi in Devanagari, the way a family doctor talks, keeping common English test names like HbA1c, BP, sugar).
- meaning: what the test checks, then what this result means ("a little above normal", "within normal").
- Do not diagnose, name a disease he has not been told he has, or suggest starting, stopping or changing any medicine or dose.
- If a value is far outside its range, say calmly that he should show the report to his doctor soon.
- summary: the overall picture in two or three sentences, the most important point first. End by saying the doctor will explain what to do.

If the image is not a lab report, return no tests and explain in "unclear".`;

export async function readReport(imageBase64: string, mediaType: 'image/jpeg' | 'image/png' | 'image/webp', lang: Lang): Promise<ReportResult> {
  const response = await getClient().beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'medium', format: betaZodOutputFormat(ReportSchema) },
    system: SYSTEM,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: mediaType, data: imageBase64 } },
          { type: 'text', text: `Read this report. Requested language: ${lang === 'hi' ? 'Hindi' : 'English'}.` },
        ],
      },
    ],
  });

  if (response.stop_reason === 'refusal') throw new ScanRefusedError('The report could not be read.');
  if (response.stop_reason === 'max_tokens' || !response.parsed_output) {
    throw new Error('The reading came back incomplete. Try again.');
  }
  return withCheckedFlags(response.parsed_output);
}

// ---------- the plain-code check ----------

const num = (s: string) => {
  const m = s.replace(/,/g, '').match(/-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : null;
};

// Compares a value with a printed range. Returns null when the range is not a
// simple number range (e.g. "Negative", "See note", age-wise tables).
export function checkFlag(value: string, range: string): Exclude<Flag, 'unknown'> | null {
  // Only plain numbers are compared ("6.8", "1,250"); "Negative" or "<0.5" are left to the lab's mark.
  if (!/^\s*-?\d/.test(value)) return null;
  const v = num(value)!;
  const r = range.replace(/,/g, '').toLowerCase().trim();
  let m = r.match(/^(-?\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(-?\d+(?:\.\d+)?)/);
  if (m) {
    const lo = Number(m[1]);
    const hi = Number(m[2]);
    return v < lo ? 'low' : v > hi ? 'high' : 'normal';
  }
  m = r.match(/^(?:<|≤|<=|up\s*to|upto|less than|below)\s*(-?\d+(?:\.\d+)?)/);
  if (m) return v > Number(m[1]) ? 'high' : 'normal';
  m = r.match(/^(?:>|≥|>=|more than|above)\s*(-?\d+(?:\.\d+)?)/);
  if (m) return v < Number(m[1]) ? 'low' : 'normal';
  return null;
}

export function withCheckedFlags(r: ReportResult): ReportResult {
  return { ...r, tests: r.tests.map((t) => ({ ...t, flag: checkFlag(t.value, t.range) ?? t.flag })) };
}
