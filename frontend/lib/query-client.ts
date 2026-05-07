import { QueryClient } from '@tanstack/react-query';

/**
 * Configuração do React Query Client
 * - staleTime: 1 hora (dados considerados frescos por 1 hora)
 * - gcTime: 24 horas (dados mantidos em cache por 24 horas)
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 60, // 1 hora
      gcTime: 1000 * 60 * 60 * 24, // 24 horas
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});
