export function formatMinorToMajorDecimal(minor: number): string {
  const negative = minor < 0;
  const abs = Math.abs(Math.trunc(minor));
  const whole = Math.floor(abs / 100);
  const cents = String(abs % 100).padStart(2, '0');
  return `${negative ? '-' : ''}${whole}.${cents}`;
}

export function minorToMajorNumber(minor: number): number {
  return Number(formatMinorToMajorDecimal(minor));
}
