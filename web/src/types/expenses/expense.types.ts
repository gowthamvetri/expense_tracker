export const TRANSACTION_TYPES = ['expense', 'income'] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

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

export const INCOME_CATEGORIES = [
  'salary',
  'freelance',
  'business',
  'investment',
  'gift',
  'refund',
  'other_income',
] as const;

export type IncomeCategory = (typeof INCOME_CATEGORIES)[number];

export const ALL_TRANSACTION_CATEGORIES = [
  ...EXPENSE_CATEGORIES,
  ...INCOME_CATEGORIES,
] as const;

export type TransactionCategory =
  (typeof ALL_TRANSACTION_CATEGORIES)[number];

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
  type: TransactionType;
  title: string;
  amountMinor: number;
  currency: 'INR';
  category: TransactionCategory;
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
  type?: TransactionType;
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
  type?: TransactionType;
  title: string;
  amountMinor: number;
  category: TransactionCategory;
  expenseDate: string;
  paymentMethod?: PaymentMethod;
  notes?: string;
}

export type UpdateExpensePayload = Partial<CreateExpensePayload>;
