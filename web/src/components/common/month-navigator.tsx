import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatMonthLabel, getAdjacentMonthKey } from '@/lib/date';

interface MonthNavigatorProps {
  month: string;
  onChange: (nextMonth: string) => void;
}

export function MonthNavigator({ month, onChange }: MonthNavigatorProps) {
  return (
    <div className="inline-flex items-center gap-1 rounded-md border bg-background p-0.5">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        aria-label="Previous month"
        onClick={() => onChange(getAdjacentMonthKey(month, 'prev'))}
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <span className="min-w-[130px] px-2 text-center text-sm font-medium">
        {formatMonthLabel(month)}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        aria-label="Next month"
        onClick={() => onChange(getAdjacentMonthKey(month, 'next'))}
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}
