'use client';

import { Calendar, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { MoneyText } from '@/components/common/money-text';
import { AddExpenseButton } from '@/components/expenses/add-expense-button';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useActiveFamily } from '@/hooks/families/use-active-family';
import { useMonths } from '@/hooks/reports/use-reports';
import { ROUTES } from '@/lib/constants/routes';
import { formatMonthLabel, getCurrentMonthKey } from '@/lib/date';

export function MonthListView() {
  const { activeFamily, activeFamilyId } = useActiveFamily();
  const { data: months, isPending, isError, refetch } =
    useMonths(activeFamilyId);
  const currentMonth = getCurrentMonthKey();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Monthly expenses"
        description={`Browse spending by month for ${activeFamily?.name ?? 'your family'}`}
        actions={<AddExpenseButton />}
      />

      <Tabs value="monthly">
        <TabsList>
          <TabsTrigger value="monthly" asChild>
            <Link href={ROUTES.MONTHLY}>Monthly</Link>
          </TabsTrigger>
          <TabsTrigger value="all" asChild>
            <Link href={ROUTES.EXPENSES}>All transactions</Link>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full rounded-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />
        </div>
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : !months || months.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-6 w-6" />}
          title="No monthly records yet"
          description="Add your first expense to start building monthly history."
          action={<AddExpenseButton label="Add first expense" />}
        />
      ) : (
        <div className="space-y-2.5">
          {months.map((m) => {
            const isCurrent = m.month === currentMonth;
            return (
              <Link
                key={m.month}
                href={ROUTES.MONTHLY_DETAIL(m.month)}
                className="block"
              >
                <Card className="transition-colors hover:bg-muted/40">
                  <CardContent className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <span className="font-medium">
                        {formatMonthLabel(m.month)}
                      </span>
                      {isCurrent ? (
                        <Badge variant="secondary">This month</Badge>
                      ) : null}
                      <span className="text-xs text-muted-foreground">
                        {m.transactionCount}{' '}
                        {m.transactionCount === 1
                          ? 'transaction'
                          : 'transactions'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MoneyText
                        amountMinor={m.totalMinor}
                        currency={activeFamily?.currency ?? 'INR'}
                      />
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
