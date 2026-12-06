import { ExpenseFilters } from '@/types/expenses/expense.types';

export const expenseKeys = {
  all: (fid: string) => ['families', fid, 'expenses'] as const,
  lists: (fid: string) => [...expenseKeys.all(fid), 'list'] as const,
  list: (fid: string, filters: ExpenseFilters) =>
    [...expenseKeys.lists(fid), filters] as const,
  detail: (fid: string, id: string) =>
    [...expenseKeys.all(fid), 'detail', id] as const,
};
