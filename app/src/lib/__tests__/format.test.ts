import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, financialYear, formatRupees, isValidIso, paiseToInput, rupeesToPaise, weekdayOf } from '../format';

describe('money', () => {
  it('turns typed rupees into whole paise', () => {
    expect(rupeesToPaise('450')).toBe(45000);
    expect(rupeesToPaise('1,250.50')).toBe(125050);
    expect(rupeesToPaise('₹ 99.9')).toBe(9990);
    expect(rupeesToPaise('0.05')).toBe(5);
  });

  it('rejects amounts that are not money', () => {
    expect(rupeesToPaise('')).toBeNull();
    expect(rupeesToPaise('12.345')).toBeNull(); // three decimals
    expect(rupeesToPaise('abc')).toBeNull();
    expect(rupeesToPaise('-50')).toBeNull();
    expect(rupeesToPaise('0')).toBeNull();
  });

  it('adds without floating-point errors', () => {
    // 0.1 + 0.2 !== 0.3 in JS floats, but 10 + 20 paise is exactly 30.
    expect(rupeesToPaise('0.1')! + rupeesToPaise('0.2')!).toBe(rupeesToPaise('0.3'));
  });

  it('shows rupees the Indian way, with two decimals only when there are paise', () => {
    expect(formatRupees(45000)).toBe('₹450');
    expect(formatRupees(125050)).toBe('₹1,250.50');
    expect(formatRupees(12345600)).toBe('₹1,23,456');
    expect(paiseToInput(125050)).toBe('1250.50');
    expect(paiseToInput(45000)).toBe('450');
  });
});

describe('dates', () => {
  it('accepts only real calendar dates', () => {
    expect(isValidIso('2026-12-22')).toBe(true);
    expect(isValidIso('2028-02-29')).toBe(true); // leap year
    expect(isValidIso('2026-02-29')).toBe(false);
    expect(isValidIso('2026-13-01')).toBe(false);
    expect(isValidIso('22-12-2026')).toBe(false);
  });

  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-30', 4)).toBe('2027-01-03');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(daysBetween('2026-12-22', '2026-12-26')).toBe(4);
  });

  it('knows the weekday', () => {
    expect(weekdayOf('2026-12-22')).toBe('tue');
    expect(weekdayOf('2026-12-27')).toBe('sun');
  });

  it('uses the April-to-March financial year', () => {
    expect(financialYear('2026-12-22')).toEqual({ label: 'FY 2026-27', start: '2026-04-01', end: '2027-03-31' });
    expect(financialYear('2027-03-31').label).toBe('FY 2026-27');
    expect(financialYear('2027-04-01').label).toBe('FY 2027-28');
  });
});
