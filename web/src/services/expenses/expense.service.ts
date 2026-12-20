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
  _familyId: string,
  filters: ExpenseFilters,
): Promise<ExpenseListResult> {
  const params = Object.fromEntries(
    Object.entries(filters).filter(
      ([, v]) => v !== undefined && v !== null && v !== '',
    ),
  );
  const { data } = await api.get<
    ApiSuccessResponse<{ items: Expense[] }, PaginationMeta>
  >('/entries', { params: { ...params, familyId: _familyId } });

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
  const list = await getExpenses(familyId, { limit: 100 });
  const found = list.items.find((e) => e.id === expenseId);
  if (!found) {
    throw new Error('Entry not found');
  }
  return found;
}

export async function createExpense(
  _familyId: string,
  payload: CreateExpensePayload,
): Promise<Expense> {
  const { data } = await api.post<
    ApiSuccessResponse<{ entryId: string; submittedAt: string }>
  >('/entries', payload, { params: { familyId: _familyId } });

  return {
    id: data.data.entryId,
    familyId: 'default',
    type: payload.type ?? 'expense',
    title: payload.title,
    amountMinor: payload.amountMinor,
    currency: 'INR',
    category: payload.category,
    expenseDate: payload.expenseDate,
    paymentMethod: payload.paymentMethod,
    notes: payload.notes,
    createdBy: {
      id: 'me',
      name: 'Me',
      isActiveMember: true,
    },
    permissions: { canEdit: true, canDelete: true },
    createdAt: data.data.submittedAt,
    updatedAt: data.data.submittedAt,
  };
}

export async function updateExpense(
  _familyId: string,
  expenseId: string,
  payload: UpdateExpensePayload,
): Promise<Expense> {
  await api.patch(`/entries/${expenseId}`, payload, {
    params: { familyId: _familyId },
  });
  return getExpense(_familyId, expenseId);
}

export async function deleteExpense(
  _familyId: string,
  expenseId: string,
): Promise<void> {
  await api.delete(`/entries/${expenseId}`, {
    params: { familyId: _familyId },
  });
}
