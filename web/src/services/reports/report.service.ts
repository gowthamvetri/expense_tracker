import { api } from '@/lib/api/client';
import { ApiSuccessResponse } from '@/lib/api/types';
import { extractFilenameFromDisposition } from '@/lib/download';
import {
  MonthListItem,
  MonthlyDays,
  MonthlySummary,
} from '@/types/reports/report.types';

export async function getMonthsList(
  familyId: string,
): Promise<MonthListItem[]> {
  const { data } = await api.get<
    ApiSuccessResponse<{ items: MonthListItem[] }>
  >(`/families/${familyId}/reports/monthly`);
  return data.data.items;
}

export async function getMonthlySummary(
  familyId: string,
  monthKey: string,
): Promise<MonthlySummary> {
  const [year, month] = monthKey.split('-');
  const { data } = await api.get<ApiSuccessResponse<MonthlySummary>>(
    `/families/${familyId}/reports/monthly/${year}/${month}/summary`,
  );
  return data.data;
}

export async function getMonthlyDays(
  familyId: string,
  monthKey: string,
  filters?: {
    category?: string;
    memberId?: string;
    q?: string;
    order?: 'asc' | 'desc';
  },
): Promise<MonthlyDays> {
  const [year, month] = monthKey.split('-');
  const params = filters
    ? Object.fromEntries(
        Object.entries(filters).filter(
          ([, v]) => v !== undefined && v !== null && v !== '',
        ),
      )
    : undefined;
  const { data } = await api.get<ApiSuccessResponse<MonthlyDays>>(
    `/families/${familyId}/reports/monthly/${year}/${month}/days`,
    { params },
  );
  return data.data;
}

export async function exportMonthlyReport(
  familyId: string,
  monthKey: string,
  format: 'csv' | 'xlsx',
): Promise<{ blob: Blob; filename: string }> {
  const response = await api.get<Blob>(
    `/families/${familyId}/reports/export`,
    {
      params: { month: monthKey, format },
      responseType: 'blob',
    },
  );
  const disposition = response.headers['content-disposition'] as
    | string
    | undefined;
  const filename = extractFilenameFromDisposition(
    disposition,
    `expenses_${monthKey}.${format}`,
  );
  return { blob: response.data, filename };
}
