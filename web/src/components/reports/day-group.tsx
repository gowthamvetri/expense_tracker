'use client';

import { MoneyText } from '@/components/common/money-text';
import { ExpenseTable } from '@/components/expenses/expense-table';
import { formatDayHeader } from '@/lib/date';
import { Expense } from '@/types/expenses/expense.types';

interface DayGroupProps {
  date: string;
  totalMinor: number;
  currency?: string;
  expenses: Expense[];
}

export function DayGroup({
  date,
  totalMinor,
  currency = 'INR',
  expenses,
}: DayGroupProps) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <h3 className="text-sm font-medium text-muted-foreground">
          {formatDayHeader(date)}
        </h3>
        <MoneyText
          amountMinor={totalMinor}
          currency={currency}
          className="text-sm font-semibold"
        />
      </div>
      <ExpenseTable expenses={expenses} hideDateColumn />
    </section>
  );
}
