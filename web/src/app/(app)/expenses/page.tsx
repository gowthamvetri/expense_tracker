'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { DataTablePagination } from '@/components/common/data-table-pagination';
import { ErrorState } from '@/components/common/error-state';
import { MoneyText } from '@/components/common/money-text';
import { AddExpenseButton } from '@/components/expenses/add-expense-button';
import { ExpenseFiltersBar } from '@/components/expenses/expense-filters';
import { ExpenseTable } from '@/components/expenses/expense-table';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useExpenseFilters } from '@/hooks/expenses/use-expense-filters';
import { useExpenses } from '@/hooks/expenses/use-expenses';
import { useActiveFamily } from '@/hooks/families/use-active-family';
import { ROUTES } from '@/lib/constants/routes';

function ExpensesPageContent() {
  const { activeFamily, activeFamilyId } = useActiveFamily();
  const { filters, setFilters, resetFilters } = useExpenseFilters();
  const { data, isPending, isFetching, isError, refetch } = useExpenses(
    activeFamilyId,
    filters,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="All transactions"
        description={`All expenses for ${activeFamily?.name ?? 'your family'}`}
        actions={<AddExpenseButton />}
      />

      <Tabs value="all">
        <TabsList>
          <TabsTrigger value="monthly" asChild>
            <Link href={ROUTES.MONTHLY}>Monthly</Link>
          </TabsTrigger>
          <TabsTrigger value="all" asChild>
            <Link href={ROUTES.EXPENSES}>All transactions</Link>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <ExpenseFiltersBar
          type={filters.type}
        q={filters.q}
          category={filters.category}
          memberId={filters.memberId}
          sort={filters.sort}
          order={filters.order}
          onChange={setFilters}
          onReset={resetFilters}
        />
        {data?.meta?.totalAmountMinor !== undefined ? (
          <div className="text-sm text-muted-foreground">
            Filtered total:{' '}
            <MoneyText
              amountMinor={data.meta.totalAmountMinor}
              currency={activeFamily?.currency ?? 'INR'}
              className="text-foreground"
            />
          </div>
        ) : null}
      </div>

      {isPending ? (
        <div className="space-y-2">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <>
          <ExpenseTable
            expenses={data?.items ?? []}
            isFetching={isFetching}
          />
          {data?.meta ? (
            <DataTablePagination
              page={data.meta.page}
              totalPages={data.meta.totalPages}
              total={data.meta.total}
              onPageChange={(page) => setFilters({ page })}
            />
          ) : null}
        </>
      )}
    </div>
  );
}

export default function ExpensesPage() {
  return (
    <Suspense>
      <ExpensesPageContent />
    </Suspense>
  );
}
