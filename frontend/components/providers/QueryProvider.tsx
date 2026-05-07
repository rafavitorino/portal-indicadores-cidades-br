'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/query-client';
import { ReactNode } from 'react';

/**
 * Provider do React Query para a aplicação
 * Deve ser usado no layout raiz para disponibilizar o cliente de queries
 * em toda a aplicação
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
