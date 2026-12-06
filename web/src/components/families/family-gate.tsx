'use client';

import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ErrorState } from '@/components/common/error-state';
import { PageSkeleton } from '@/components/common/page-skeleton';
import { FamilyProvider } from '@/contexts/families/FamilyContext';
import { familyKeys } from '@/hooks/families/query-keys';
import { useFamilies } from '@/hooks/families/use-families';
import { registerApiCallbacks } from '@/lib/api/interceptors';
import { NoFamilyState } from './no-family-state';

export function FamilyGate({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const { data: families, isPending, isError, refetch } = useFamilies();

  React.useEffect(() => {
    registerApiCallbacks({
      onFamilyAccessLost: () => {
        queryClient.invalidateQueries({ queryKey: familyKeys.all });
        toast.error('You no longer have access to this family');
      },
    });
  }, [queryClient]);

  if (isPending) {
    return (
      <div className="mx-auto max-w-6xl p-6">
        <PageSkeleton />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-md p-6">
        <ErrorState
          title="Couldn't load your families"
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  if (!families || families.length === 0) {
    return <NoFamilyState />;
  }

  return <FamilyProvider families={families}>{children}</FamilyProvider>;
}
