export const EXPENSE_CATEGORIES = [
  'food',
  'groceries',
  'transportation',
  'electricity',
  'water',
  'rent',
  'medical',
  'shopping',
  'education',
  'entertainment',
  'household',
  'other',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const PAYMENT_METHODS = [
  'cash',
  'upi',
  'card',
  'bank_transfer',
  'other',
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export interface Expense {
  id: string;
  familyId: string;
  title: string;
  amountMinor: number;
  currency: 'INR';
  category: ExpenseCategory;
  expenseDate: string;
  paymentMethod?: PaymentMethod;
  notes?: string;
  createdBy: {
    id: string;
    name: string;
    isActiveMember: boolean;
  };
  permissions: {
    canEdit: boolean;
    canDelete: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseFilters {
  page?: number;
  limit?: number;
  month?: string;
  from?: string;
  to?: string;
  category?: string;
  memberId?: string;
  q?: string;
  sort?: 'expenseDate' | 'amountMinor' | 'createdAt';
  order?: 'asc' | 'desc';
}

export interface CreateExpensePayload {
  title: string;
  amountMinor: number;
  category: ExpenseCategory;
  expenseDate: string;
  paymentMethod?: PaymentMethod;
  notes?: string;
}

export type UpdateExpensePayload = Partial<CreateExpensePayload>;
