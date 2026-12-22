// The HTTP part: POST /scan (prescription) and POST /report (lab report).
// Kept separate from index.ts so tests can call it without opening a port.
import Anthropic from '@anthropic-ai/sdk';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { guard, type GuardOptions } from './guard.js';
import { readReport, type Lang, type ReportResult } from './report.js';
import { readPrescription, ScanRefusedError, type ScanResult } from './scan.js';

const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB of image (base64 is ~4/3 of that)

const ImageRequest = z.object({
  image: z
    .string()
    .min(100, 'The image is empty.')
    .max(Math.ceil((MAX_IMAGE_BYTES * 4) / 3), 'The image is too large (max 8 MB).')
    .regex(/^[A-Za-z0-9+/=\s]+$/, 'The image must be base64.'),
  mediaType: z.enum(['image/jpeg', 'image/png', 'image/webp']).default('image/jpeg'),
});
const ReportRequest = ImageRequest.extend({ lang: z.enum(['en', 'hi']).default('en') });

type MediaType = 'image/jpeg' | 'image/png' | 'image/webp';
export type Readers = {
  scan: (image: string, mediaType: MediaType) => Promise<ScanResult>;
  report: (image: string, mediaType: MediaType, lang: Lang) => Promise<ReportResult>;
};

// One place that turns any failure into a status code and a plain sentence.
// Details stay in the server log; the photo itself is never logged.
function sendError(res: Response, e: unknown) {
  if (e instanceof ScanRefusedError) {
    res.status(422).json({ error: e.message });
  } else if (e instanceof Anthropic.AuthenticationError) {
    console.error('Reading failed: no valid Claude API credentials.');
    res.status(503).json({ error: 'Reading is not set up on the server yet.' });
  } else if (e instanceof Anthropic.RateLimitError) {
    res.status(503).json({ error: 'Too many requests right now. Wait a minute and try again.' });
  } else if (e instanceof Anthropic.BadRequestError) {
    console.error('Reading rejected:', e.message);
    res.status(422).json({ error: "That photo couldn't be read. Try a clearer, well-lit photo." });
  } else if (e instanceof Anthropic.APIError) {
    console.error(`Claude API error ${e.status}:`, e.message);
    res.status(502).json({ error: 'The reading service had a problem. Try again in a moment.' });
  } else if (e instanceof Error && /credentials|api key|apiKey|authToken/i.test(e.message)) {
    console.error('Reading failed: no Claude API credentials configured.');
    res.status(503).json({ error: 'Reading is not set up on the server yet.' });
  } else {
    console.error('Reading failed:', e);
    res.status(500).json({ error: e instanceof Error ? e.message : 'Something went wrong.' });
  }
}

export function createApp(readers: Partial<Readers> = {}, limits: GuardOptions = {}) {
  const scan = readers.scan ?? readPrescription;
  const report = readers.report ?? readReport;

  const app = express();
  app.disable('x-powered-by');
  // Hosts like Render put a proxy in front; trust it so req.ip is the phone's address.
  app.set('trust proxy', 1);
  // The app talks to this server from the phone (and from the web build in development).
  app.use(cors());
  app.use(express.json({ limit: '12mb' }));

  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Everything below /health costs money, so it goes through the guard.
  const guarded = guard(limits);

  app.post('/scan', guarded, async (req: Request, res: Response) => {
    const parsed = ImageRequest.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Bad request.' });
      return;
    }
    try {
      res.json(await scan(parsed.data.image.replace(/\s/g, ''), parsed.data.mediaType));
    } catch (e) {
      sendError(res, e);
    }
  });

  app.post('/report', guarded, async (req: Request, res: Response) => {
    const parsed = ReportRequest.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Bad request.' });
      return;
    }
    try {
      res.json(await report(parsed.data.image.replace(/\s/g, ''), parsed.data.mediaType, parsed.data.lang));
    } catch (e) {
      sendError(res, e);
    }
  });

  // Malformed JSON and oversized bodies land here.
  app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, _next: NextFunction) => {
    const tooBig = err.type === 'entity.too.large';
    res.status(err.status ?? 500).json({ error: tooBig ? 'The image is too large (max 8 MB).' : 'Bad request.' });
  });

  return app;
}
