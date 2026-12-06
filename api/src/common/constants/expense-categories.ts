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
