'use client';

import * as React from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ExpenseFilters } from '@/types/expenses/expense.types';

export function useExpenseFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const filters = React.useMemo<ExpenseFilters>(() => {
    const pageRaw = Number(searchParams.get('page') ?? '1');
    const limitRaw = Number(searchParams.get('limit') ?? '20');
    const sortParam = searchParams.get('sort');
    const orderParam = searchParams.get('order');
    const typeParam = searchParams.get('type');

    return {
      type:
        typeParam === 'expense' || typeParam === 'income'
          ? typeParam
          : undefined,
      page: Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : 1,
      limit:
        Number.isFinite(limitRaw) && limitRaw > 0 && limitRaw <= 100
          ? limitRaw
          : 20,
      month: searchParams.get('month') || undefined,
      from: searchParams.get('from') || undefined,
      to: searchParams.get('to') || undefined,
      category: searchParams.get('category') || undefined,
      memberId: searchParams.get('member') || undefined,
      q: searchParams.get('q') || undefined,
      sort:
        sortParam === 'amountMinor' || sortParam === 'createdAt'
          ? sortParam
          : 'expenseDate',
      order: orderParam === 'asc' ? 'asc' : 'desc',
    };
  }, [searchParams]);

  const setFilters = React.useCallback(
    (patch: Partial<ExpenseFilters>) => {
      const next = new URLSearchParams(searchParams.toString());

      const mapKey = (k: keyof ExpenseFilters) =>
        k === 'memberId' ? 'member' : k;

      for (const [key, val] of Object.entries(patch) as Array<
        [keyof ExpenseFilters, unknown]
      >) {
        const paramKey = mapKey(key);
        if (val === undefined || val === null || val === '') {
          next.delete(paramKey);
        } else {
          next.set(paramKey, String(val));
        }
      }

      if (!('page' in patch)) {
        next.delete('page');
      }

      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const resetFilters = React.useCallback(() => {
    router.replace(pathname, { scroll: false });
  }, [pathname, router]);

  return { filters, setFilters, resetFilters };
}
