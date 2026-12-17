import { cn } from '@/lib/utils';
import { TransactionCategory } from '@/types/expenses/expense.types';
import { CATEGORY_META } from './categories';

interface CategoryChipProps {
  category: TransactionCategory;
  className?: string;
}

export function CategoryChip({ category, className }: CategoryChipProps) {
  const meta = CATEGORY_META[category] ?? CATEGORY_META.other;
  const Icon = meta.icon;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium',
        meta.chipClass,
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{meta.label}</span>
    </span>
  );
}
