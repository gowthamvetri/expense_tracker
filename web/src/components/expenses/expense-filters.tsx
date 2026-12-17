'use client';

import * as React from 'react';
import { Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useActiveFamily } from '@/hooks/families/use-active-family';
import { useMembers } from '@/hooks/families/use-families';
import { useDebounce } from '@/hooks/use-debounce';
import {
  ALL_TRANSACTION_CATEGORIES,
  TransactionType,
} from '@/types/expenses/expense.types';
import { CATEGORY_META } from './categories';

interface ExpenseFiltersBarProps {
  type?: TransactionType;
  q?: string;
  category?: string;
  memberId?: string;
  sort?: 'expenseDate' | 'amountMinor' | 'createdAt';
  order?: 'asc' | 'desc';
  showSort?: boolean;
  onChange: (patch: {
    type?: TransactionType;
    q?: string;
    category?: string;
    memberId?: string;
    sort?: 'expenseDate' | 'amountMinor' | 'createdAt';
    order?: 'asc' | 'desc';
  }) => void;
  onReset?: () => void;
}

export function ExpenseFiltersBar({
  type,
  q = '',
  category = '',
  memberId = '',
  sort = 'expenseDate',
  order = 'desc',
  showSort = true,
  onChange,
  onReset,
}: ExpenseFiltersBarProps) {
  const { activeFamilyId } = useActiveFamily();
  const { data: members } = useMembers(activeFamilyId);

  const [searchInput, setSearchInput] = React.useState(q);
  const debouncedSearch = useDebounce(searchInput, 300);

  React.useEffect(() => {
    setSearchInput(q);
  }, [q]);

  React.useEffect(() => {
    if (debouncedSearch !== q) {
      onChange({ q: debouncedSearch || undefined });
    }
  }, [debouncedSearch, q, onChange]);

  const hasFilters = Boolean(type || q || category || memberId);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-[180px] flex-1 sm:max-w-[240px]">
        <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search title..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="pl-8"
        />
      </div>

      <Select
        value={type || 'all'}
        onValueChange={(v) =>
          onChange({
            type: v === 'all' ? undefined : (v as TransactionType),
          })
        }
      >
        <SelectTrigger className="w-[130px]">
          <SelectValue placeholder="Type" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All types</SelectItem>
          <SelectItem value="expense">Expenses</SelectItem>
          <SelectItem value="income">Income</SelectItem>
        </SelectContent>
      </Select>

      <Select
        value={category || 'all'}
        onValueChange={(v) =>
          onChange({ category: v === 'all' ? undefined : v })
        }
      >
        <SelectTrigger className="w-[150px]">
          <SelectValue placeholder="Category" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All categories</SelectItem>
          {ALL_TRANSACTION_CATEGORIES.map((cat) => (
            <SelectItem key={cat} value={cat}>
              {CATEGORY_META[cat].label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={memberId || 'all'}
        onValueChange={(v) =>
          onChange({ memberId: v === 'all' ? undefined : v })
        }
      >
        <SelectTrigger className="w-[150px]">
          <SelectValue placeholder="Member" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All members</SelectItem>
          {(members ?? []).map((m) => (
            <SelectItem key={m.userId} value={m.userId}>
              {m.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {showSort ? (
        <Select
          value={`${sort}:${order}`}
          onValueChange={(v) => {
            const [s, o] = v.split(':') as [
              'expenseDate' | 'amountMinor' | 'createdAt',
              'asc' | 'desc',
            ];
            onChange({ sort: s, order: o });
          }}
        >
          <SelectTrigger className="w-[165px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="expenseDate:desc">Newest date</SelectItem>
            <SelectItem value="expenseDate:asc">Oldest date</SelectItem>
            <SelectItem value="amountMinor:desc">Highest amount</SelectItem>
            <SelectItem value="amountMinor:asc">Lowest amount</SelectItem>
          </SelectContent>
        </Select>
      ) : null}

      {hasFilters && onReset ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setSearchInput('');
            onReset();
          }}
        >
          <X className="h-4 w-4" />
          Clear
        </Button>
      ) : null}
    </div>
  );
}
