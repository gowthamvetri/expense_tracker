'use client';

import * as React from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ExpenseDialog } from './expense-dialog';

type ButtonVariants = Pick<React.ComponentProps<typeof Button>, 'variant' | 'size'>;

export function AddExpenseButton({
  className,
  variant = 'default',
  size = 'default',
  label = 'Add expense',
}: {
  className?: string;
  variant?: ButtonVariants['variant'];
  size?: ButtonVariants['size'];
  label?: string;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <Button
        variant={variant}
        size={size}
        className={className}
        onClick={() => setOpen(true)}
      >
        <Plus className="h-4 w-4" />
        <span>{label}</span>
      </Button>
      <ExpenseDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
