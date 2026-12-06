import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  getMonthsList,
  getMonthlyDays,
  getMonthlySummary,
} from '@/services/reports/report.service';
import { reportKeys } from './query-keys';

export function useMonths(familyId: string) {
  return useQuery({
    queryKey: reportKeys.months(familyId),
    queryFn: () => getMonthsList(familyId),
    enabled: Boolean(familyId),
  });
}

export function useMonthlySummary(familyId: string, monthKey: string) {
  return useQuery({
    queryKey: reportKeys.summary(familyId, monthKey),
    queryFn: () => getMonthlySummary(familyId, monthKey),
    enabled: Boolean(familyId) && Boolean(monthKey),
    placeholderData: keepPreviousData,
  });
}

export function useMonthlyDays(
  familyId: string,
  monthKey: string,
  filters?: {
    category?: string;
    memberId?: string;
    q?: string;
    order?: 'asc' | 'desc';
  },
) {
  return useQuery({
    queryKey: reportKeys.days(familyId, monthKey, filters),
    queryFn: () => getMonthlyDays(familyId, monthKey, filters),
    enabled: Boolean(familyId) && Boolean(monthKey),
    placeholderData: keepPreviousData,
  });
}
