import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { reportKeys } from '@/hooks/reports/query-keys';
import {
  createExpense,
  deleteExpense,
  updateExpense,
} from '@/services/expenses/expense.service';
import {
  CreateExpensePayload,
  UpdateExpensePayload,
} from '@/types/expenses/expense.types';
import { expenseKeys } from './query-keys';

export function useCreateExpense(familyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateExpensePayload) =>
      createExpense(familyId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: expenseKeys.all(familyId) });
      queryClient.invalidateQueries({ queryKey: reportKeys.all(familyId) });
      toast.success('Expense added');
    },
  });
}

export function useUpdateExpense(familyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      expenseId,
      payload,
    }: {
      expenseId: string;
      payload: UpdateExpensePayload;
    }) => updateExpense(familyId, expenseId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: expenseKeys.all(familyId) });
      queryClient.invalidateQueries({ queryKey: reportKeys.all(familyId) });
      toast.success('Expense updated');
    },
  });
}

export function useDeleteExpense(familyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (expenseId: string) => deleteExpense(familyId, expenseId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: expenseKeys.all(familyId) });
      queryClient.invalidateQueries({ queryKey: reportKeys.all(familyId) });
      toast.success('Expense deleted');
    },
  });
}
