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
