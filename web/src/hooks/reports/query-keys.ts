export const reportKeys = {
  all: (fid: string) => ['families', fid, 'reports'] as const,
  months: (fid: string) => [...reportKeys.all(fid), 'months'] as const,
  summary: (fid: string, month: string) =>
    [...reportKeys.all(fid), 'summary', month] as const,
  days: (
    fid: string,
    month: string,
    filters?: Record<string, string | undefined>,
  ) => [...reportKeys.all(fid), 'days', month, filters ?? {}] as const,
};
