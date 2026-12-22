import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import type { ScanResult } from '../src/scan.js';

const IMAGE = 'A'.repeat(400);
const SAMPLE: ScanResult = { doctor: '', hospital: '', date: null, reason: '', medicines: [], unclear: [] };
const scan = async () => SAMPLE;

describe('guard', () => {
  it('needs the app key when one is set', async () => {
    const app = createApp({ scan }, { appKey: 'family-secret' });
    expect((await request(app).post('/scan').send({ image: IMAGE })).status).toBe(401);
    expect((await request(app).post('/scan').set('x-sehat-key', 'wrong').send({ image: IMAGE })).status).toBe(401);
    expect((await request(app).post('/scan').set('x-sehat-key', 'family-secret').send({ image: IMAGE })).status).toBe(200);
  });

  it('keeps /health open, so the host can check the server is up', async () => {
    const app = createApp({ scan }, { appKey: 'family-secret' });
    expect((await request(app).get('/health')).status).toBe(200);
  });

  it('limits readings per hour, then allows them again', async () => {
    let t = 0;
    const app = createApp({ scan }, { perHour: 2, perDay: 100, now: () => t });
    expect((await request(app).post('/scan').send({ image: IMAGE })).status).toBe(200);
    expect((await request(app).post('/scan').send({ image: IMAGE })).status).toBe(200);
    expect((await request(app).post('/scan').send({ image: IMAGE })).status).toBe(429);
    t += 60 * 60 * 1000;
    expect((await request(app).post('/scan').send({ image: IMAGE })).status).toBe(200);
  });

  it('stops all readings at the daily cap', async () => {
    let t = 0;
    const app = createApp({ scan }, { perHour: 100, perDay: 1, now: () => t });
    expect((await request(app).post('/scan').send({ image: IMAGE })).status).toBe(200);
    const res = await request(app).post('/report').send({ image: IMAGE });
    expect(res.status).toBe(429);
    expect(res.body.error).toMatch(/daily limit/);
    t += 24 * 60 * 60 * 1000;
    expect((await request(app).post('/scan').send({ image: IMAGE })).status).toBe(200);
  });
});
