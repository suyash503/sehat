// Guards for a server on the public internet, where every reading costs money:
// 1. An app key: requests must carry the key the Sehat app was built with.
//    (It ships inside the APK, so it stops strangers and bots, not a determined
//    person who unpacks the app. The limits below cap the damage either way.)
// 2. A per-address hourly limit, so one phone or bot can't loop.
// 3. A daily cap on all readings, so the monthly bill has a ceiling.
// Counters live in memory and reset when the server restarts; fine for one family.
import { timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

export type GuardOptions = {
  appKey?: string; // unset = no key needed (running on your own laptop)
  perHour?: number;
  perDay?: number;
  now?: () => number; // for tests
};

function sameKey(given: string, expected: string) {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  // Constant-time compare, so the key can't be guessed one character at a time.
  return a.length === b.length && timingSafeEqual(a, b);
}

export function guard({ appKey, perHour = 10, perDay = 20, now = Date.now }: GuardOptions = {}) {
  const hourly = new Map<string, { start: number; count: number }>();
  let day = { start: now(), count: 0 };
  const HOUR = 60 * 60 * 1000;
  const DAY = 24 * HOUR;

  return (req: Request, res: Response, next: NextFunction) => {
    if (appKey && !sameKey(req.get('x-sehat-key') ?? '', appKey)) {
      res.status(401).json({ error: 'This server only answers the Sehat app.' });
      return;
    }

    const t = now();
    if (t - day.start >= DAY) day = { start: t, count: 0 };
    if (day.count >= perDay) {
      res.status(429).json({ error: 'The daily limit for readings is used up. Try again tomorrow.' });
      return;
    }

    const ip = req.ip ?? 'unknown';
    let mine = hourly.get(ip);
    if (!mine || t - mine.start >= HOUR) mine = { start: t, count: 0 };
    if (mine.count >= perHour) {
      res.status(429).json({ error: 'Too many readings from this phone. Wait an hour and try again.' });
      return;
    }

    mine.count += 1;
    day.count += 1;
    hourly.set(ip, mine);
    if (hourly.size > 1000) hourly.clear(); // never grows without bound
    next();
  };
}
