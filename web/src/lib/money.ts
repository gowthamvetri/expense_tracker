const AMOUNT_INPUT_REGEX = /^\d{1,9}(?:\.\d{1,2})?$/;

export function toMinor(input: string): number {
  const cleaned = input.trim().replace(/,/g, '');
  if (!AMOUNT_INPUT_REGEX.test(cleaned)) {
    throw new Error('Invalid amount format');
  }
  const [wholePart, fracPart = ''] = cleaned.split('.');
  const minor =
    Number(wholePart) * 100 + Number(fracPart.padEnd(2, '0'));
  if (!Number.isSafeInteger(minor) || minor <= 0) {
    throw new Error('Amount must be greater than zero');
  }
  return minor;
}

export function fromMinor(minor: number): string {
  const abs = Math.abs(Math.trunc(minor));
  const whole = Math.floor(abs / 100);
  const cents = String(abs % 100).padStart(2, '0');
  return `${minor < 0 ? '-' : ''}${whole}.${cents}`;
}

export function formatMoney(
  minor: number,
  currency = 'INR',
  options?: { compact?: boolean },
): string {
  const major = Number(fromMinor(minor));
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: minor % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
    ...(options?.compact ? { notation: 'compact' } : {}),
  }).format(major);
}
