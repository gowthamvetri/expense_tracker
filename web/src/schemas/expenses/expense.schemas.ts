import { z } from 'zod';
import {
  ALL_TRANSACTION_CATEGORIES,
  PAYMENT_METHODS,
  TRANSACTION_TYPES,
} from '@/types/expenses/expense.types';

export const expenseFormSchema = z.object({
  type: z.enum(TRANSACTION_TYPES).default('expense'),
  amount: z
    .string()
    .trim()
    .refine(
      (val) => {
        const cleaned = val.replace(/,/g, '');
        if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(cleaned)) return false;
        return Number(cleaned) > 0;
      },
      { message: 'Enter a valid amount greater than 0' },
    ),
  title: z
    .string()
    .trim()
    .min(1, 'Title is required')
    .max(120, 'Title must be at most 120 characters'),
  category: z.enum(ALL_TRANSACTION_CATEGORIES),
  expenseDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a valid date'),
  paymentMethod: z.enum(PAYMENT_METHODS).optional().or(z.literal('')),
  notes: z
    .string()
    .trim()
    .max(500, 'Notes must be at most 500 characters')
    .optional(),
});

export type ExpenseFormValues = z.infer<typeof expenseFormSchema>;
