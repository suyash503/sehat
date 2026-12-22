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

export const scanAvailable = SCAN_URL.length > 0;

export async function scanPrescription(base64: string): Promise<ScanResult> {
  if (!scanAvailable) throw new Error('Scanning is not set up. Type the medicines in instead.');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60_000);
  try {
    const res = await fetch(`${SCAN_URL}/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: base64, mediaType: 'image/jpeg' }),
      signal: controller.signal,
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) throw new Error(body?.error ?? `The scan server answered ${res.status}.`);
    return body as ScanResult;
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') throw new Error('Reading the photo took too long. Try again or type it in.');
    if (e instanceof TypeError) throw new Error("Couldn't reach the scan server. Is it running and on the same Wi-Fi?");
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
