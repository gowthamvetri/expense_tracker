import { formatMinorToMajorDecimal, minorToMajorNumber } from './money.util';
import {
  formatUtcDateToYmd,
  getMonthUtcRange,
  getPreviousMonth,
  parseCalendarDateToUtcMidnight,
  parseMonthString,
} from './date.util';
import { escapeCsvCell, formatCsvRow, sanitizeCsvTextCell } from './csv.util';
import {
  generateInviteCode,
  normalizeInviteCode,
  sha256Hex,
} from './crypto.util';

describe('Common utils', () => {
  describe('money.util', () => {
    it('formats minor units to major decimal string', () => {
      expect(formatMinorToMajorDecimal(1250)).toBe('12.50');
      expect(formatMinorToMajorDecimal(0)).toBe('0.00');
      expect(formatMinorToMajorDecimal(5)).toBe('0.05');
      expect(minorToMajorNumber(120000)).toBe(1200);
    });
  });

  describe('date.util', () => {
    it('parses YYYY-MM-DD to UTC midnight and formats back', () => {
      const d = parseCalendarDateToUtcMidnight('2026-03-31');
      expect(d.toISOString()).toBe('2026-03-31T00:00:00.000Z');
      expect(formatUtcDateToYmd(d)).toBe('2026-03-31');
    });

    it('rejects invalid calendar dates like Feb 30', () => {
      expect(() => parseCalendarDateToUtcMidnight('2026-02-30')).toThrow();
    });

    it('computes month UTC range including leap year Feb', () => {
      const feb2024 = getMonthUtcRange(2024, 2);
      expect(feb2024.daysInMonth).toBe(29);
      expect(feb2024.start.toISOString()).toBe('2024-02-01T00:00:00.000Z');
      expect(feb2024.end.toISOString()).toBe('2024-03-01T00:00:00.000Z');
    });

    it('computes previous month across year boundary', () => {
      expect(getPreviousMonth(2026, 1)).toEqual({
        year: 2025,
        month: 12,
        monthKey: '2025-12',
      });
      expect(parseMonthString('2026-03')).toEqual({
        year: 2026,
        month: 3,
        monthKey: '2026-03',
      });
    });
  });

  describe('csv.util', () => {
    it('guards against formula injection', () => {
      expect(sanitizeCsvTextCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
      expect(sanitizeCsvTextCell('+123')).toBe("'+123");
      expect(sanitizeCsvTextCell('-123')).toBe("'-123");
      expect(sanitizeCsvTextCell('@cmd')).toBe("'@cmd");
      expect(sanitizeCsvTextCell('Groceries')).toBe('Groceries');
    });

    it('escapes quotes and commas RFC-4180 style', () => {
      expect(escapeCsvCell('Milk, "Fresh"')).toBe('"Milk, ""Fresh"""');
      expect(formatCsvRow(['2026-03-01', '=evil', 100])).toBe(
        "2026-03-01,'=evil,100\r\n",
      );
    });
  });

  describe('crypto.util', () => {
    it('generates 10-char Crockford Base32 invite code with hyphen', () => {
      const code = generateInviteCode();
      expect(code).toMatch(/^[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/);
      expect(normalizeInviteCode(` ${code.toLowerCase()} `)).toBe(
        code.replace('-', ''),
      );
      expect(sha256Hex('abc')).toHaveLength(64);
    });
  });
});
