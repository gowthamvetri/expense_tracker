import {
  Expense,
  TransactionCategory,
  TransactionType,
} from '../expenses/expense.types';

export interface MonthListItem {
  month: string;
  totalMinor: number;
  transactionCount: number;
}

export interface MonthlySummary {
  month: string;
  currency: 'INR';
  totalMinor: number;
  totalExpenseMinor: number;
  totalIncomeMinor: number;
  netBalanceMinor: number;
  transactionCount: number;
  previousMonthTotalMinor: number;
  topCategory: { category: TransactionCategory; totalMinor: number } | null;
  byCategory: Array<{
    category: TransactionCategory;
    type: TransactionType;
    totalMinor: number;
    count: number;
  }>;
  byMember: Array<{
    userId: string;
    name: string;
    totalMinor: number;
    expenseMinor: number;
    incomeMinor: number;
    count: number;
    isActiveMember: boolean;
  }>;
  daily: Array<{
    date: string;
    totalMinor: number;
    incomeMinor: number;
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
