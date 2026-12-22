import { describe, expect, it } from 'vitest';
import { dateIn, DAY_SHORT, DICTS, monthIn, timesIn } from '../i18n';

// Walks both dictionaries side by side: every English entry needs a non-empty Hindi one.
function emptyHindi(en: unknown, hi: unknown, path = ''): string[] {
  if (typeof en === 'string') return typeof hi === 'string' && hi.trim() ? [] : [path];
  if (typeof en === 'function') return typeof hi === 'function' ? [] : [path];
  if (Array.isArray(en)) return Array.isArray(hi) && hi.length === en.length ? [] : [path];
  return Object.keys(en as object).flatMap((k) => emptyHindi((en as never)[k], (hi as never)?.[k], `${path}.${k}`));
}

describe('i18n', () => {
  it('has a Hindi line for every English one', () => {
    expect(emptyHindi(DICTS.en, DICTS.hi)).toEqual([]);
  });

  it('writes dates in each language, with ordinary digits', () => {
    expect(dateIn('en', '2026-12-22')).toBe('22 Dec 2026');
    expect(dateIn('hi', '2026-12-22')).toBe('22 दिसंबर 2026');
    expect(monthIn('hi', '2026-04')).toBe('अप्रैल 2026');
  });

  it('names days and medicine times', () => {
    expect(DAY_SHORT.hi.mon).toBe('सोम');
    expect(timesIn(DICTS.hi, { morning: 1, afternoon: 0, night: 1 })).toBe('सुबह, रात');
    expect(timesIn(DICTS.en, { morning: 0, afternoon: 0, night: 0 })).toBe('when needed');
  });

  it('counts in Hindi', () => {
    expect(DICTS.hi.today.dosesTaken(2, 5)).toBe('5 में से 2 खुराक ली गई');
    expect(DICTS.hi.medicines.medicineCount(3)).toBe('3 दवाइयाँ');
  });
});
