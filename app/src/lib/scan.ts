// Sends a prescription photo to our small scan server, which asks an AI model
// to read it. The API key lives on the server, never inside the app.
// The result only pre-fills the form: a person checks it before saving.
import type { Food } from './queries';

// Set in app/.env as EXPO_PUBLIC_SCAN_URL, e.g. http://192.168.1.5:4000
const SCAN_URL = process.env.EXPO_PUBLIC_SCAN_URL ?? '';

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

export async function scanPrescription(base64: string): Promise<ScanResult> {
  if (!scanAvailable) throw new ScanError('off');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60_000);
  try {
    const res = await fetch(`${SCAN_URL}/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: base64, mediaType: 'image/jpeg' }),
      signal: controller.signal,
    });
    if (res.status === 503) throw new ScanError('unavailable');
    if (res.status === 400 || res.status === 413 || res.status === 422) throw new ScanError('unreadable');
    if (!res.ok) throw new ScanError('failed');
    return (await res.json()) as ScanResult;
  } catch (e) {
    if (e instanceof ScanError) throw e;
    if (e instanceof Error && e.name === 'AbortError') throw new ScanError('timeout');
    if (e instanceof TypeError) throw new ScanError('unreachable');
    throw new ScanError('failed');
  } finally {
    clearTimeout(timer);
  }
}
