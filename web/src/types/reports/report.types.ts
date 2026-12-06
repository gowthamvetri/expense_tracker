import { Expense, ExpenseCategory } from '../expenses/expense.types';

export interface MonthListItem {
  month: string;
  totalMinor: number;
  transactionCount: number;
}

export interface MonthlySummary {
  month: string;
  currency: 'INR';
  totalMinor: number;
  transactionCount: number;
  previousMonthTotalMinor: number;
  topCategory: { category: ExpenseCategory; totalMinor: number } | null;
  byCategory: Array<{
    category: ExpenseCategory;
    totalMinor: number;
    count: number;
  }>;
  byMember: Array<{
    userId: string;
    name: string;
    totalMinor: number;
    count: number;
    isActiveMember: boolean;
  }>;
  daily: Array<{
    date: string;
    totalMinor: number;
    count: number;
  }>;
}

export interface MonthlyDays {
  month: string;
  totalMinor: number;
  transactionCount: number;
  days: Array<{
    date: string;
    totalMinor: number;
    count: number;
    expenses: Expense[];
  }>;
}
