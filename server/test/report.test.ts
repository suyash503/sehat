import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { checkFlag, withCheckedFlags, type ReportResult } from '../src/report.js';

const IMAGE = 'A'.repeat(400);
const SAMPLE: ReportResult = {
  lab: 'City Lab',
  date: '2026-12-18',
  title: 'Blood sugar',
  tests: [{ name: 'HbA1c', simple_name: '3-month sugar average', value: '6.8', unit: '%', range: '4.0 - 5.6', flag: 'high', meaning: 'A little above normal.' }],
  summary: 'Sugar is a little high. Your doctor will explain what to do.',
  ask_doctor: ['Should my medicine change?'],
  unclear: [],
};

describe('checkFlag', () => {
  it('compares against a printed range', () => {
    expect(checkFlag('6.8', '4.0 - 5.6')).toBe('high');
    expect(checkFlag('5.0', '4.0-5.6')).toBe('normal');
    expect(checkFlag('3.1', '4.0 to 5.6')).toBe('low');
    expect(checkFlag('1,250', '1000 – 1500')).toBe('normal');
  });

  it('understands "less than" and "more than" limits', () => {
    expect(checkFlag('230', '< 200')).toBe('high');
    expect(checkFlag('180', 'Upto 200')).toBe('normal');
    expect(checkFlag('35', '> 40')).toBe('low');
  });

  it('gives no answer when the numbers cannot be compared', () => {
    expect(checkFlag('Negative', 'Negative')).toBeNull();
    expect(checkFlag('6.8', '')).toBeNull();
    expect(checkFlag('12', 'See table')).toBeNull();
  });

  it('overrides a wrong mark from the model, keeps it when it cannot check', () => {
    const fixed = withCheckedFlags({
      ...SAMPLE,
      tests: [
        { ...SAMPLE.tests[0], flag: 'normal' }, // model said normal, range says high
        { ...SAMPLE.tests[0], value: 'Trace', range: 'Nil', flag: 'high' }, // nothing to compare: keep
      ],
    });
    expect(fixed.tests.map((t) => t.flag)).toEqual(['high', 'high']);
  });
});

describe('POST /report', () => {
  it('passes the image and language to the reader', async () => {
    let seen: unknown[] = [];
    const app = createApp({
      report: async (...args) => {
        seen = args;
        return SAMPLE;
      },
    });
    const res = await request(app).post('/report').send({ image: IMAGE, lang: 'hi' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual(SAMPLE);
    expect(seen).toEqual([IMAGE, 'image/jpeg', 'hi']);
  });

  it('rejects an unknown language before calling the model', async () => {
    let called = false;
    const app = createApp({
      report: async () => {
        called = true;
        return SAMPLE;
      },
    });
    expect((await request(app).post('/report').send({ image: IMAGE, lang: 'fr' })).status).toBe(400);
    expect(called).toBe(false);
  });
});
