import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';

interface MoneyTextProps {
  amountMinor: number;
  currency?: string;
  className?: string;
  compact?: boolean;
}

export function MoneyText({
  amountMinor,
  currency = 'INR',
  className,
  compact,
}: MoneyTextProps) {
  return (
    <span className={cn('font-medium tabular-nums', className)}>
      {formatMoney(amountMinor, currency, { compact })}
    </span>
  );
}
