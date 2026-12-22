// Sends a prescription photo to our small scan server, which asks an AI model
// to read it. The API key lives on the server, never inside the app.
// The result only pre-fills the form: a person checks it before saving.
import type { Food } from './queries';

// Set in app/.env as EXPO_PUBLIC_SCAN_URL, e.g. http://192.168.1.5:4000
const SCAN_URL = process.env.EXPO_PUBLIC_SCAN_URL ?? '';
// Must match SEHAT_APP_KEY on the server when it runs online (empty on a laptop).
const SCAN_KEY = process.env.EXPO_PUBLIC_SCAN_KEY ?? '';

export type ScannedMedicine = {
  name: string;
  dose: string;
  morning: boolean;
  afternoon: boolean;
  night: boolean;
  food: Food;
  days: number | null;
};

export type ScanResult = {
  doctor: string;
  hospital: string;
  date: string | null;
  reason: string;
  medicines: ScannedMedicine[];
  unclear: string[]; // anything the model couldn't read confidently
};

// Errors carry a short code; the screen shows the matching sentence in Hindi or English.
export type ScanErrorCode = 'off' | 'timeout' | 'unreachable' | 'unavailable' | 'unreadable' | 'failed';
export class ScanError extends Error {
  constructor(public code: ScanErrorCode) {
    super(code);
  }
}

export const scanAvailable = SCAN_URL.length > 0;

// Sends a photo to one of the server's endpoints and returns its JSON answer.
async function post<T>(path: string, body: object): Promise<T> {
  if (!scanAvailable) throw new ScanError('off');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90_000);
  try {
    const res = await fetch(`${SCAN_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(SCAN_KEY ? { 'x-sehat-key': SCAN_KEY } : {}) },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    // 401 = wrong app key, 429 = hourly or daily limit reached: both mean "not now".
    if (res.status === 503 || res.status === 401 || res.status === 429) throw new ScanError('unavailable');
    if (res.status === 400 || res.status === 413 || res.status === 422) throw new ScanError('unreadable');
    if (!res.ok) throw new ScanError('failed');
    return (await res.json()) as T;
  } catch (e) {
    if (e instanceof ScanError) throw e;
    if (e instanceof Error && e.name === 'AbortError') throw new ScanError('timeout');
    if (e instanceof TypeError) throw new ScanError('unreachable');
    throw new ScanError('failed');
  } finally {
    clearTimeout(timer);
  }
}

export function scanPrescription(base64: string) {
  return post<ScanResult>('/scan', { image: base64, mediaType: 'image/jpeg' });
}

// ---------- lab reports ----------

export type ReportFlag = 'low' | 'normal' | 'high' | 'unknown';

export type ReportResult = {
  lab: string;
  date: string | null;
  title: string;
  tests: { name: string; simple_name: string; value: string; unit: string; range: string; flag: ReportFlag; meaning: string }[];
  summary: string;
  ask_doctor: string[];
  unclear: string[];
};

// The explanations come back in the language the app is in.
export function readReport(base64: string, lang: 'en' | 'hi') {
  return post<ReportResult>('/report', { image: base64, mediaType: 'image/jpeg', lang });
}
