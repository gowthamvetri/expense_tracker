'use client';

import * as React from 'react';
import { MoreHorizontal, Pencil, Receipt, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { EmptyState } from '@/components/common/empty-state';
import { MemberAvatar } from '@/components/common/member-avatar';
import { MoneyText } from '@/components/common/money-text';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useDeleteExpense } from '@/hooks/expenses/use-expense-mutations';
import { useActiveFamily } from '@/hooks/families/use-active-family';
import { formatFullDate } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import { Expense } from '@/types/expenses/expense.types';
import { AddExpenseButton } from './add-expense-button';
import { CategoryChip } from './category-chip';
import { ExpenseDetailSheet } from './expense-detail-sheet';
import { ExpenseDialog } from './expense-dialog';

interface ExpenseTableProps {
  expenses: Expense[];
  hideDateColumn?: boolean;
  isFetching?: boolean;
}

export function ExpenseTable({
  expenses,
  hideDateColumn = false,
  isFetching = false,
}: ExpenseTableProps) {
  const { activeFamilyId } = useActiveFamily();
  const deleteExpense = useDeleteExpense(activeFamilyId);

  const [selected, setSelected] = React.useState<Expense | null>(null);
  const [editing, setEditing] = React.useState<Expense | null>(null);
  const [deleting, setDeleting] = React.useState<Expense | null>(null);

  if (expenses.length === 0) {
    return (
      <EmptyState
        icon={<Receipt className="h-6 w-6" />}
        title="No expenses found"
        description="Add an expense or adjust your filters to see transactions."
        action={<AddExpenseButton label="Add first expense" />}
      />
    );
  }

  return (
    <>
      <div
        className={`rounded-lg border transition-opacity ${
          isFetching ? 'opacity-60' : ''
        }`}
      >
        <Table>
          <TableHeader>
            <TableRow>
              {!hideDateColumn ? (
                <TableHead className="w-[120px]">Date</TableHead>
              ) : null}
              <TableHead>Title</TableHead>
              <TableHead className="hidden md:table-cell">Category</TableHead>
              <TableHead className="hidden sm:table-cell">Member</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {expenses.map((exp) => (
              <TableRow
                key={exp.id}
                onClick={() => setSelected(exp)}
                className="group cursor-pointer"
              >
                {!hideDateColumn ? (
                  <TableCell className="text-xs text-muted-foreground">
                    {formatFullDate(exp.expenseDate)}
                  </TableCell>
                ) : null}
                <TableCell>
                  <div className="font-medium">{exp.title}</div>
                  {exp.notes ? (
                    <div className="max-w-[260px] truncate text-xs text-muted-foreground">
                      {exp.notes}
                    </div>
                  ) : null}
                  <div className="mt-1 flex items-center gap-2 md:hidden">
                    <CategoryChip category={exp.category} />
                  </div>
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <CategoryChip category={exp.category} />
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  <div className="flex items-center gap-2">
                    <MemberAvatar
                      name={exp.createdBy.name}
                      className="h-6 w-6"
                    />
                    <span className="text-sm">{exp.createdBy.name}</span>
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  {exp.type === 'income' ? (
                    <span className="text-emerald-600 dark:text-emerald-400">
                      +
                      <MoneyText
                        amountMinor={exp.amountMinor}
                        currency={exp.currency}
                      />
                    </span>
                  ) : (
                    <MoneyText
                      amountMinor={exp.amountMinor}
                      currency={exp.currency}
                    />
                  )}
                </TableCell>
                <TableCell
                  onClick={(e) => e.stopPropagation()}
                  className="text-right"
                >
                  {exp.permissions.canEdit || exp.permissions.canDelete ? (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Actions for ${exp.title}`}
                          className="h-8 w-8 opacity-70 group-hover:opacity-100"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {exp.permissions.canEdit ? (
                          <DropdownMenuItem onClick={() => setEditing(exp)}>
                            <Pencil className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                        ) : null}
                        {exp.permissions.canDelete ? (
                          <DropdownMenuItem
                            onClick={() => setDeleting(exp)}
                            className="text-destructive focus:text-destructive"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        ) : null}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  ) : null}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ExpenseDetailSheet
        expense={selected}
        onOpenChange={(open) => !open && setSelected(null)}
        onEdit={(exp) => setEditing(exp)}
        onDelete={(exp) => setDeleting(exp)}
      />

      <ExpenseDialog
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditing(null)}
        expense={editing}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete expense"
        description={
          deleting
            ? `Delete "${deleting.title} · ${formatMoney(
                deleting.amountMinor,
                deleting.currency,
              )}"? This can't be undone.`
            : ''
        }
        confirmLabel="Delete"
        isPending={deleteExpense.isPending}
        onConfirm={() => {
          if (!deleting) return;
          deleteExpense.mutate(deleting.id, {
            onSuccess: () => setDeleting(null),
          });
        }}
      />
    </>
  );
}
