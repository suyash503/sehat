import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { ScanRefusedError, type ScanResult } from '../src/scan.js';

const IMAGE = 'A'.repeat(400); // stands in for base64 JPEG data
const SAMPLE: ScanResult = {
  doctor: 'Dr. Mehta',
  hospital: '',
  date: '2026-12-22',
  reason: 'Diabetes follow-up',
  medicines: [{ name: 'Metformin', dose: '500 mg', morning: true, afternoon: false, night: true, food: 'after', days: 30 }],
  unclear: [],
};

describe('POST /scan', () => {
  it('returns what the reader found', async () => {
    let seen = '';
    const app = createApp({ scan: async (image) => {
      seen = image;
      return SAMPLE;
    } });
    const res = await request(app).post('/scan').send({ image: IMAGE, mediaType: 'image/jpeg' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual(SAMPLE);
    expect(seen).toBe(IMAGE);
  });

  it('rejects a missing or non-base64 image before calling the model', async () => {
    let called = false;
    const app = createApp({ scan: async () => {
      called = true;
      return SAMPLE;
    } });
    expect((await request(app).post('/scan').send({})).status).toBe(400);
    expect((await request(app).post('/scan').send({ image: '<script>'.repeat(50) })).status).toBe(400);
    expect((await request(app).post('/scan').send({ image: IMAGE, mediaType: 'application/pdf' })).status).toBe(400);
    expect(called).toBe(false);
  });

  it('answers malformed JSON with 400, not a crash', async () => {
    const res = await request(createApp({ scan: async () => SAMPLE })).post('/scan').set('Content-Type', 'application/json').send('{oops');
    expect(res.status).toBe(400);
    expect(res.body.error).toBeTruthy();
  });

  it('turns a refusal into a plain message', async () => {
    const app = createApp({ scan: async () => {
      throw new ScanRefusedError('The image could not be read. Please type the medicines in.');
    } });
    const res = await request(app).post('/scan').send({ image: IMAGE });
    expect(res.status).toBe(422);
    expect(res.body.error).toMatch(/type the medicines in/);
  });

  it('says scanning is not set up when there are no Claude credentials', async () => {
    // Uses the real reader. With no key or sign-in, the SDK fails before any network call.
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.ANTHROPIC_AUTH_TOKEN;
    const res = await request(createApp()).post('/scan').send({ image: IMAGE });
    expect(res.status).toBe(503);
    expect(res.body.error).toMatch(/not set up/);
  });
});

describe('GET /health', () => {
  it('is ok', async () => {
    const res = await request(createApp({ scan: async () => SAMPLE })).get('/health');
    expect(res.body).toEqual({ ok: true });
  });
});
