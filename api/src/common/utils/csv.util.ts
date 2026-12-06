const FORMULA_PREFIX_CHARS = new Set(['=', '+', '-', '@', '\t', '\r']);

export function sanitizeCsvTextCell(value: string): string {
  if (value.length > 0 && FORMULA_PREFIX_CHARS.has(value[0])) {
    return `'${value}`;
  }
  return value;
}

export function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) {
    return '';
  }
  const str = typeof value === 'number' ? String(value) : sanitizeCsvTextCell(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function formatCsvRow(
  cells: Array<string | number | null | undefined>,
): string {
  return `${cells.map(escapeCsvCell).join(',')}\r\n`;
}
