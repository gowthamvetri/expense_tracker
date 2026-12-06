'use client';

import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import { PageSkeleton } from '@/components/common/page-skeleton';
import { useCurrentUser } from '@/hooks/auth/use-current-user';
import { registerApiCallbacks } from '@/lib/api/interceptors';
import { clearAccessToken, getAccessToken, setAccessToken } from '@/lib/api/token-store';
import { ROUTES } from '@/lib/constants/routes';
import { refreshSession } from '@/services/auth/auth.service';

export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [bootstrapped, setBootstrapped] = React.useState(() =>
    Boolean(getAccessToken()),
  );

  React.useEffect(() => {
    registerApiCallbacks({
      onAuthFailure: () => {
        queryClient.clear();
        router.replace(ROUTES.LOGIN);
      },
    });
  }, [queryClient, router]);

  React.useEffect(() => {
    let active = true;
    if (getAccessToken()) {
      setBootstrapped(true);
      return;
    }

    refreshSession()
      .then((res) => {
        if (!active) return;
        setAccessToken(res.accessToken);
        setBootstrapped(true);
      })
      .catch(() => {
        if (!active) return;
        clearAccessToken();
        queryClient.clear();
        const nextParam =
          pathname && pathname !== '/'
            ? `?next=${encodeURIComponent(pathname)}`
            : '';
        router.replace(`${ROUTES.LOGIN}${nextParam}`);
      });

    return () => {
      active = false;
    };
  }, [pathname, queryClient, router]);

  const { isPending, isError } = useCurrentUser(bootstrapped);

  React.useEffect(() => {
    if (bootstrapped && isError) {
      clearAccessToken();
      queryClient.clear();
      router.replace(ROUTES.LOGIN);
    }
  }, [bootstrapped, isError, queryClient, router]);

  if (!bootstrapped || isPending || isError) {
    return (
      <div className="mx-auto max-w-6xl p-6">
        <PageSkeleton />
      </div>
    );
  }

  return <>{children}</>;
}
