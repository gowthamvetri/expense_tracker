'use client';

import { ArrowLeft, Receipt } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { MoneyText } from '@/components/common/money-text';
import { MonthNavigator } from '@/components/common/month-navigator';
import { AddExpenseButton } from '@/components/expenses/add-expense-button';
import { ExpenseFiltersBar } from '@/components/expenses/expense-filters';
import { DayGroup } from '@/components/reports/day-group';
import { ExportMenu } from '@/components/reports/export-menu';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useExpenseFilters } from '@/hooks/expenses/use-expense-filters';
import { useActiveFamily } from '@/hooks/families/use-active-family';
import { useMonthlyDays } from '@/hooks/reports/use-reports';
import { ROUTES } from '@/lib/constants/routes';

interface MonthDetailViewProps {
  month: string;
}

export function MonthDetailView({ month }: MonthDetailViewProps) {
  const router = useRouter();
  const { activeFamily, activeFamilyId } = useActiveFamily();
  const { filters, setFilters, resetFilters } = useExpenseFilters();

  const { data, isPending, isError, refetch } = useMonthlyDays(
    activeFamilyId,
    month,
    {
      category: filters.category,
      memberId: filters.memberId,
      q: filters.q,
      order: filters.order,
    },
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" asChild>
          <Link href={ROUTES.MONTHLY}>
            <ArrowLeft className="h-4 w-4" />
            Monthly
          </Link>
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <ExportMenu month={month} />
          <AddExpenseButton />
        </div>
      </div>

      <div className="sticky top-14 z-10 flex flex-col gap-3 rounded-lg border bg-background/95 p-4 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <MonthNavigator
          month={month}
          onChange={(nextMonth) =>
            router.push(ROUTES.MONTHLY_DETAIL(nextMonth))
          }
        />
        {data ? (
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">Total</span>
            <MoneyText
              amountMinor={data.totalMinor}
              currency={activeFamily?.currency ?? 'INR'}
              className="text-base font-semibold"
            />
            <span className="text-muted-foreground">
              · {data.transactionCount}{' '}
              {data.transactionCount === 1 ? 'transaction' : 'transactions'}
            </span>
          </div>
        ) : null}
      </div>

      <ExpenseFiltersBar
        q={filters.q}
        category={filters.category}
        memberId={filters.memberId}
        showSort={false}
        onChange={(patch) => setFilters(patch)}
        onReset={resetFilters}
      />

      {isPending ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full rounded-lg" />
          <Skeleton className="h-32 w-full rounded-lg" />
        </div>
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : !data || data.days.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-6 w-6" />}
          title="No expenses for this month"
          description="Add an expense or clear filters to see daily spending."
          action={<AddExpenseButton label="Add expense" />}
        />
      ) : (
        <div className="space-y-6">
          {data.days.map((day) => (
            <DayGroup
              key={day.date}
              date={day.date}
              totalMinor={day.totalMinor}
              currency={activeFamily?.currency ?? 'INR'}
              expenses={day.expenses}
            />
          ))}
        </div>
      )}
    </div>
  );
}
