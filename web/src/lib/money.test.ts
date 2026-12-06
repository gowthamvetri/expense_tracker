import { describe, expect, it } from 'vitest';
import { formatMoney, fromMinor, toMinor } from './money';

describe('money helpers', () => {
  it('parses decimal strings to integer minor units', () => {
    expect(toMinor('120.50')).toBe(12050);
    expect(toMinor('120.5')).toBe(12050);
    expect(toMinor('1,200')).toBe(120000);
    expect(toMinor(' 42.05 ')).toBe(4205);
  });

  it('rejects invalid or zero amounts', () => {
    expect(() => toMinor('0')).toThrow();
    expect(() => toMinor('1.234')).toThrow();
    expect(() => toMinor('abc')).toThrow();
    expect(() => toMinor('-50')).toThrow();
  });

  it('formats minor units to string and en-IN currency', () => {
    expect(fromMinor(12050)).toBe('120.50');
    expect(formatMoney(125000, 'INR')).toContain('1,250');
  });
});
