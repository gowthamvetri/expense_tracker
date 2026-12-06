import { addMonths, format, parse, subMonths } from 'date-fns';

export function getCurrentMonthKey(): string {
  return format(new Date(), 'yyyy-MM');
}

export function getTodayYmd(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function formatMonthLabel(monthKey: string): string {
  const date = parse(monthKey, 'yyyy-MM', new Date());
  return format(date, 'MMMM yyyy');
}

export function getAdjacentMonthKey(
  monthKey: string,
  direction: 'prev' | 'next',
): string {
  const date = parse(monthKey, 'yyyy-MM', new Date());
  const next = direction === 'prev' ? subMonths(date, 1) : addMonths(date, 1);
  return format(next, 'yyyy-MM');
}

export function formatDayHeader(ymd: string): string {
  const date = parse(ymd, 'yyyy-MM-dd', new Date());
  return format(date, 'EEE, d MMM');
}

export function formatFullDate(ymd: string): string {
  const date = parse(ymd, 'yyyy-MM-dd', new Date());
  return format(date, 'd MMM yyyy');
}
