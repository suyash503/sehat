// The HTTP part: one endpoint, POST /scan. Kept separate from index.ts so
// tests can call it without opening a port.
import Anthropic from '@anthropic-ai/sdk';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { readPrescription, ScanRefusedError, type ScanResult } from './scan.js';

const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB of image (base64 is ~4/3 of that)

const ScanRequest = z.object({
  image: z
    .string()
    .min(100, 'The image is empty.')
    .max(Math.ceil((MAX_IMAGE_BYTES * 4) / 3), 'The image is too large (max 8 MB).')
    .regex(/^[A-Za-z0-9+/=\s]+$/, 'The image must be base64.'),
  mediaType: z.enum(['image/jpeg', 'image/png', 'image/webp']).default('image/jpeg'),
});

type Reader = (image: string, mediaType: 'image/jpeg' | 'image/png' | 'image/webp') => Promise<ScanResult>;

export function createApp(read: Reader = readPrescription) {
  const app = express();
  app.disable('x-powered-by');
  // The app talks to this server from the phone (and from the web build in development).
  app.use(cors());
  app.use(express.json({ limit: '12mb' }));

  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/scan', async (req: Request, res: Response) => {
    const parsed = ScanRequest.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Bad request.' });
      return;
    }
    try {
      const result = await read(parsed.data.image.replace(/\s/g, ''), parsed.data.mediaType);
      res.json(result);
    } catch (e) {
      // Typed SDK errors, most specific first. The phone gets a plain sentence;
      // details stay in the server log. The photo itself is never logged.
      if (e instanceof ScanRefusedError) {
        res.status(422).json({ error: e.message });
      } else if (e instanceof Anthropic.AuthenticationError) {
        console.error('Scan failed: no valid Claude API credentials.');
        res.status(503).json({ error: 'Scanning is not set up on the server yet. Type the medicines in for now.' });
      } else if (e instanceof Anthropic.RateLimitError) {
        res.status(503).json({ error: 'Too many scans right now. Wait a minute and try again.' });
      } else if (e instanceof Anthropic.BadRequestError) {
        console.error('Scan rejected:', e.message);
        res.status(422).json({ error: "That photo couldn't be read. Try a clearer, well-lit photo." });
      } else if (e instanceof Anthropic.APIError) {
        console.error(`Claude API error ${e.status}:`, e.message);
        res.status(502).json({ error: 'The reading service had a problem. Try again in a moment.' });
      } else if (e instanceof Error && /credentials|api key|apiKey|authToken/i.test(e.message)) {
        console.error('Scan failed: no Claude API credentials configured.');
        res.status(503).json({ error: 'Scanning is not set up on the server yet. Type the medicines in for now.' });
      } else {
        console.error('Scan failed:', e);
        res.status(500).json({ error: e instanceof Error ? e.message : 'Something went wrong.' });
      }
    }
  });

  // Malformed JSON and oversized bodies land here.
  app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, _next: NextFunction) => {
    const tooBig = err.type === 'entity.too.large';
    res.status(err.status ?? 500).json({ error: tooBig ? 'The image is too large (max 8 MB).' : 'Bad request.' });
  });

  return app;
}
