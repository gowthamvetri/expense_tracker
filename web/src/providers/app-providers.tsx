'use client';

import * as React from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { setupApiInterceptors } from '@/lib/api/interceptors';
import { createQueryClient } from '@/lib/query/query-client';
import { ThemeProvider } from './theme-provider';

setupApiInterceptors();

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = React.useState(() => createQueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem
        disableTransitionOnChange
      >
        <TooltipProvider>
          {children}
          <Toaster position="bottom-right" duration={3000} />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
