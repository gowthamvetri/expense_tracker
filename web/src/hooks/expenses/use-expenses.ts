import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getExpense, getExpenses } from '@/services/expenses/expense.service';
import { ExpenseFilters } from '@/types/expenses/expense.types';
import { expenseKeys } from './query-keys';

export function useExpenses(familyId: string, filters: ExpenseFilters) {
  return useQuery({
    queryKey: expenseKeys.list(familyId, filters),
    queryFn: () => getExpenses(familyId, filters),
    enabled: Boolean(familyId),
    placeholderData: keepPreviousData,
  });
}

export function useExpense(familyId: string, expenseId: string) {
  return useQuery({
    queryKey: expenseKeys.detail(familyId, expenseId),
    queryFn: () => getExpense(familyId, expenseId),
    enabled: Boolean(familyId) && Boolean(expenseId),
  });
}
