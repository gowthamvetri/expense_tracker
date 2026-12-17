'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
  useCreateExpense,
  useUpdateExpense,
} from '@/hooks/expenses/use-expense-mutations';
import { useActiveFamily } from '@/hooks/families/use-active-family';
import { ApiError } from '@/lib/api/api-error';
import { getTodayYmd } from '@/lib/date';
import { fromMinor, toMinor } from '@/lib/money';
import {
  ExpenseFormValues,
  expenseFormSchema,
} from '@/schemas/expenses/expense.schemas';
import {
  EXPENSE_CATEGORIES,
  Expense,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  TransactionType,
} from '@/types/expenses/expense.types';
import { CATEGORY_META } from './categories';
import { DatePickerField } from './date-picker-field';
import { PAYMENT_METHOD_LABELS } from './payment-methods';

interface ExpenseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expense?: Expense | null;
}

export function ExpenseDialog({
  open,
  onOpenChange,
  expense,
}: ExpenseDialogProps) {
  const { activeFamilyId } = useActiveFamily();
  const createExpense = useCreateExpense(activeFamilyId);
  const updateExpense = useUpdateExpense(activeFamilyId);
  const isEditing = Boolean(expense);

  const form = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: {
      type: 'expense',
      amount: '',
      title: '',
      category: 'food',
      expenseDate: getTodayYmd(),
      paymentMethod: '',
      notes: '',
    },
  });

  const currentType = form.watch('type');
  const availableCategories =
    currentType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  React.useEffect(() => {
    if (open) {
      if (expense) {
        form.reset({
          type: expense.type ?? 'expense',
          amount: fromMinor(expense.amountMinor),
          title: expense.title,
          category: expense.category,
          expenseDate: expense.expenseDate,
          paymentMethod: expense.paymentMethod ?? '',
          notes: expense.notes ?? '',
        });
      } else {
        form.reset({
          type: 'expense',
          amount: '',
          title: '',
          category: 'food',
          expenseDate: getTodayYmd(),
          paymentMethod: '',
          notes: '',
        });
      }
    }
  }, [open, expense, form]);

  const handleTypeChange = (nextType: TransactionType) => {
    form.setValue('type', nextType);
    form.setValue('category', nextType === 'income' ? 'salary' : 'food');
  };

  const isPending = createExpense.isPending || updateExpense.isPending;

  const onSubmit = (values: ExpenseFormValues) => {
    const payload = {
      type: values.type,
      title: values.title.trim(),
      amountMinor: toMinor(values.amount),
      category: values.category,
      expenseDate: values.expenseDate,
      ...(values.paymentMethod
        ? { paymentMethod: values.paymentMethod }
        : {}),
      ...(values.notes?.trim() ? { notes: values.notes.trim() } : {}),
    };

    const handleError = (err: unknown) => {
      if (err instanceof ApiError && err.details) {
        for (const d of err.details) {
          if (
            d.field === 'title' ||
            d.field === 'category' ||
            d.field === 'expenseDate' ||
            d.field === 'notes'
          ) {
            form.setError(d.field, { message: d.message });
          } else if (d.field === 'amountMinor') {
            form.setError('amount', { message: d.message });
          }
        }
      }
    };

    if (expense) {
      updateExpense.mutate(
        { expenseId: expense.id, payload },
        {
          onSuccess: () => onOpenChange(false),
          onError: handleError,
        },
      );
    } else {
      createExpense.mutate(payload, {
        onSuccess: () => onOpenChange(false),
        onError: handleError,
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>
            {isEditing
              ? currentType === 'income'
                ? 'Edit income'
                : 'Edit expense'
              : currentType === 'income'
                ? 'Add income'
                : 'Add expense'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <Tabs
            value={currentType}
            onValueChange={(v) => handleTypeChange(v as TransactionType)}
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="expense">Expense</TabsTrigger>
              <TabsTrigger value="income">Income</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="space-y-1.5">
            <Label htmlFor="expense-amount">Amount (₹) *</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xl font-semibold text-muted-foreground">
                ₹
              </span>
              <Input
                id="expense-amount"
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                autoFocus
                className="h-12 pl-8 text-2xl font-semibold tabular-nums"
                {...form.register('amount')}
              />
            </div>
            {form.formState.errors.amount ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.amount.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="expense-title">Title *</Label>
            <Input
              id="expense-title"
              placeholder="e.g. Weekly groceries"
              {...form.register('title')}
            />
            {form.formState.errors.title ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.title.message}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="expense-category">Category *</Label>
              <Controller
                control={form.control}
                name="category"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="expense-category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {availableCategories.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {CATEGORY_META[cat].label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="expense-date">Date *</Label>
              <Controller
                control={form.control}
                name="expenseDate"
                render={({ field }) => (
                  <DatePickerField
                    id="expense-date"
                    value={field.value}
                    onChange={field.onChange}
                    disabled={isPending}
                  />
                )}
              />
              {form.formState.errors.expenseDate ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.expenseDate.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="expense-payment">Payment method (optional)</Label>
            <Controller
              control={form.control}
              name="paymentMethod"
              render={({ field }) => (
                <Select
                  value={field.value || 'none'}
                  onValueChange={(v) => field.onChange(v === 'none' ? '' : v)}
                >
                  <SelectTrigger id="expense-payment">
                    <SelectValue placeholder="Select payment method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {PAYMENT_METHODS.map((pm) => (
                      <SelectItem key={pm} value={pm}>
                        {PAYMENT_METHOD_LABELS[pm]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="expense-notes">Notes (optional)</Label>
            <Textarea
              id="expense-notes"
              placeholder="Optional details..."
              rows={2}
              {...form.register('notes')}
            />
            {form.formState.errors.notes ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.notes.message}
              </p>
            ) : null}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? 'Saving...'
                : currentType === 'income'
                  ? 'Save income'
                  : 'Save expense'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
