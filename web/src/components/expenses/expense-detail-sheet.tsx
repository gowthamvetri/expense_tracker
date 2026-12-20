'use client';

import { Pencil, Trash2 } from 'lucide-react';
import { MemberAvatar } from '@/components/common/member-avatar';
import { MoneyText } from '@/components/common/money-text';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { formatFullDate } from '@/lib/date';
import { Expense } from '@/types/expenses/expense.types';
import { CategoryChip } from './category-chip';
import { PAYMENT_METHOD_LABELS } from './payment-methods';

interface ExpenseDetailSheetProps {
  expense: Expense | null;
  onOpenChange: (open: boolean) => void;
  onEdit: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
}

export function ExpenseDetailSheet({
  expense,
  onOpenChange,
  onEdit,
  onDelete,
}: ExpenseDetailSheetProps) {
  if (!expense) return null;

  return (
    <Sheet open={Boolean(expense)} onOpenChange={onOpenChange}>
      <SheetContent className="px-6">
        <SheetHeader>
          <SheetTitle className="pr-6">{expense.title}</SheetTitle>
          <SheetDescription>
            {formatFullDate(expense.expenseDate)}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-5">
          <div className="rounded-lg border bg-muted/30 p-4">
            <div className="text-xs text-muted-foreground">Amount</div>
            <div className="mt-1 text-3xl font-semibold">
              <MoneyText
                amountMinor={expense.amountMinor}
                currency={expense.currency}
              />
            </div>
          </div>

          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">Category</dt>
              <dd>
                <CategoryChip category={expense.category} />
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">Added by</dt>
              <dd className="flex items-center gap-2">
                <MemberAvatar name={expense.createdBy.name} className="h-6 w-6" />
                <span>
                  {expense.createdBy.name}
                  {!expense.createdBy.isActiveMember ? ' (Former member)' : ''}
                </span>
              </dd>
            </div>
            {expense.paymentMethod ? (
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">Payment method</dt>
                <dd>{PAYMENT_METHOD_LABELS[expense.paymentMethod]}</dd>
              </div>
            ) : null}
            {expense.notes ? (
              <div className="space-y-1 pt-2">
                <dt className="text-muted-foreground">Notes</dt>
                <dd className="rounded-md border bg-muted/20 p-2.5 text-sm">
                  {expense.notes}
                </dd>
              </div>
            ) : null}
          </dl>

          {expense.permissions.canEdit || expense.permissions.canDelete ? (
            <div className="flex gap-2 pt-4">
              {expense.permissions.canEdit ? (
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    onOpenChange(false);
                    onEdit(expense);
                  }}
                >
                  <Pencil className="h-4 w-4" />
                  Edit
                </Button>
              ) : null}
              {expense.permissions.canDelete ? (
                <Button
                  variant="destructive"
                  className="flex-1"
                  onClick={() => {
                    onOpenChange(false);
                    onDelete(expense);
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
