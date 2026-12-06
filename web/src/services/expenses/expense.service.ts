import { api } from '@/lib/api/client';
import { ApiSuccessResponse, PaginationMeta } from '@/lib/api/types';
import {
  CreateExpensePayload,
  Expense,
  ExpenseFilters,
  UpdateExpensePayload,
} from '@/types/expenses/expense.types';

export interface ExpenseListResult {
  items: Expense[];
  meta: PaginationMeta;
}

export async function getExpenses(
  familyId: string,
  filters: ExpenseFilters,
): Promise<ExpenseListResult> {
  const params = Object.fromEntries(
    Object.entries(filters).filter(
      ([, v]) => v !== undefined && v !== null && v !== '',
    ),
  );
  const { data } = await api.get<
    ApiSuccessResponse<{ items: Expense[] }, PaginationMeta>
  >(`/families/${familyId}/expenses`, { params });

  return {
    items: data.data.items,
    meta: data.meta ?? {
      page: filters.page ?? 1,
      limit: filters.limit ?? 20,
      total: data.data.items.length,
      totalPages: 1,
    },
  };
}

export async function getExpense(
  familyId: string,
  expenseId: string,
): Promise<Expense> {
  const { data } = await api.get<ApiSuccessResponse<{ expense: Expense }>>(
    `/families/${familyId}/expenses/${expenseId}`,
  );
  return data.data.expense;
}

export async function createExpense(
  familyId: string,
  payload: CreateExpensePayload,
): Promise<Expense> {
  const { data } = await api.post<ApiSuccessResponse<{ expense: Expense }>>(
    `/families/${familyId}/expenses`,
    payload,
  );
  return data.data.expense;
}

export async function updateExpense(
  familyId: string,
  expenseId: string,
  payload: UpdateExpensePayload,
): Promise<Expense> {
  const { data } = await api.patch<ApiSuccessResponse<{ expense: Expense }>>(
    `/families/${familyId}/expenses/${expenseId}`,
    payload,
  );
  return data.data.expense;
}

export async function deleteExpense(
  familyId: string,
  expenseId: string,
): Promise<void> {
  await api.delete(`/families/${familyId}/expenses/${expenseId}`);
}
