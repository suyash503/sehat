import { describe, expect, it } from 'vitest';
import type { Summary } from '../summary';
import { esc, summaryHtml } from '../summaryHtml';

const base: Summary = {
  today: '2026-12-22',
  profile: { name: 'Test Patient', birth_year: 1965, blood_group: 'B+', allergies: 'Penicillin', conditions: 'Diabetes', emergency_contact: '' },
  medicines: [
    { id: 1, prescription_id: 1, name: 'Metformin', dose: '500 mg', morning: 1, afternoon: 0, night: 1, food: 'after', start_date: '2026-12-01', end_date: null, notes: '' },
  ],
  readings: [{ id: 1, date: '2026-12-20', kind: 'reading', title: 'Blood pressure', value: '138/88', details: '', photo: null }],
  diagnoses: [],
  tests: [],
  visits: [],
};

describe('doctor summary', () => {
  it('escapes anything typed by the user', () => {
    expect(esc('<script>alert(1)</script>')).toBe('&lt;script&gt;alert(1)&lt;/script&gt;');
    const html = summaryHtml({ ...base, profile: { ...base.profile!, name: 'A <b>bold</b> "name"' } });
    expect(html).toContain('A &lt;b&gt;bold&lt;/b&gt; &quot;name&quot;');
    expect(html).not.toContain('<b>bold</b>');
  });

  it('lists medicines, allergies and readings', () => {
    const html = summaryHtml(base);
    expect(html).toContain('Metformin');
    expect(html).toContain('morning, night, after food');
    expect(html).toContain('Penicillin');
    expect(html).toContain('138/88');
    expect(html).toContain('Blood group B+');
  });

  it('says "None recorded" instead of leaving sections blank', () => {
    const html = summaryHtml({ ...base, medicines: [], readings: [] });
    expect(html.match(/None recorded\./g)?.length).toBe(5);
  });
});
