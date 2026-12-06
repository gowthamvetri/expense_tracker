import { HttpStatus } from '@nestjs/common';
import { DateTime } from 'luxon';
import { ERROR_CODES } from '../constants/error-codes';
import { AppException } from '../exceptions/app.exception';

const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_REGEX = /^(\d{4})-(\d{2})$/;

export function parseCalendarDateToUtcMidnight(dateStr: string): Date {
  const match = DATE_REGEX.exec(dateStr);
  if (!match) {
    throw new AppException(
      ERROR_CODES.VALIDATION_ERROR,
      HttpStatus.BAD_REQUEST,
      'Invalid date format, expected YYYY-MM-DD',
      [{ field: 'expenseDate', message: 'must be YYYY-MM-DD' }],
    );
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = DateTime.utc(year, month, day);
  if (!dt.isValid) {
    throw new AppException(
      ERROR_CODES.VALIDATION_ERROR,
      HttpStatus.BAD_REQUEST,
      'Invalid calendar date',
      [{ field: 'expenseDate', message: 'must be a valid calendar date' }],
    );
  }
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatUtcDateToYmd(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseMonthString(monthStr: string): {
  year: number;
  month: number;
  monthKey: string;
} {
  const match = MONTH_REGEX.exec(monthStr);
  if (!match) {
    throw new AppException(
      ERROR_CODES.INVALID_MONTH,
      HttpStatus.BAD_REQUEST,
      'Invalid month format, expected YYYY-MM',
    );
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (year < 2000 || year > 2100 || month < 1 || month > 12) {
    throw new AppException(
      ERROR_CODES.INVALID_MONTH,
      HttpStatus.BAD_REQUEST,
      'Month out of valid range',
    );
  }
  return {
    year,
    month,
    monthKey: `${year}-${String(month).padStart(2, '0')}`,
  };
}

export function getMonthUtcRange(
  year: number,
  month: number,
): { start: Date; end: Date; daysInMonth: number } {
  if (year < 2000 || year > 2100 || month < 1 || month > 12) {
    throw new AppException(
      ERROR_CODES.INVALID_MONTH,
      HttpStatus.BAD_REQUEST,
      'Invalid month',
    );
  }
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 1));
  const daysInMonth = DateTime.utc(year, month, 1).daysInMonth ?? 30;
  return { start, end, daysInMonth };
}

export function getPreviousMonth(
  year: number,
  month: number,
): { year: number; month: number; monthKey: string } {
  if (month === 1) {
    return { year: year - 1, month: 12, monthKey: `${year - 1}-12` };
  }
  const prev = month - 1;
  return {
    year,
    month: prev,
    monthKey: `${year}-${String(prev).padStart(2, '0')}`,
  };
}

export function getCurrentMonthInTimezone(timezone: string): string {
  const now = DateTime.now().setZone(timezone);
  const effective = now.isValid ? now : DateTime.now().setZone('Asia/Kolkata');
  return effective.toFormat('yyyy-MM');
}

export function getTodayInTimezone(timezone: string): string {
  const now = DateTime.now().setZone(timezone);
  const effective = now.isValid ? now : DateTime.now().setZone('Asia/Kolkata');
  return effective.toFormat('yyyy-MM-dd');
}

export function isValidIanaTimezone(tz: string): boolean {
  return DateTime.now().setZone(tz).isValid;
}
