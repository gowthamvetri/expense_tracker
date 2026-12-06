import { Suspense } from 'react';
import { PageSkeleton } from '@/components/common/page-skeleton';
import { MonthDetailView } from '@/components/monthly/month-detail-view';

export default async function MonthDetailPage({
  params,
}: {
  params: Promise<{ month: string }>;
}) {
  const { month } = await params;

  return (
    <Suspense fallback={<PageSkeleton />}>
      <MonthDetailView month={month} />
    </Suspense>
  );
}
