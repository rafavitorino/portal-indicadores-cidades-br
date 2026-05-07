import { useQuery } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { buscarMunicipios } from '@/lib/api-client';
import type { BuscaMunicipiosResponse } from '@/types/api';

/**
 * Hook para busca de municípios com debounce e React Query
 * 
 * - Aplica debounce de 300ms antes de disparar a busca
 * - Só dispara busca com 3 ou mais caracteres
 * - Usa React Query para cache automático
 * 
 * @param searchTerm - Termo de busca digitado pelo usuário
 * @returns Query state do React Query (data, isLoading, error)
 */
export function useAutocompleteMunicipios(searchTerm: string) {
  const [debouncedTerm, setDebouncedTerm] = useState(searchTerm);

  // Debounce de 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedTerm(searchTerm);
    }, 300);

    return () => {
      clearTimeout(timer);
    };
  }, [searchTerm]);

  // Só dispara query se tiver 3+ caracteres
  const shouldFetch = debouncedTerm.trim().length >= 3;

  const query = useQuery<BuscaMunicipiosResponse>({
    queryKey: ['municipios', 'busca', debouncedTerm],
    queryFn: () => buscarMunicipios(debouncedTerm),
    enabled: shouldFetch,
    staleTime: 1000 * 60 * 60, // 1 hora
    gcTime: 1000 * 60 * 60 * 24, // 24 horas
  });

  return {
    ...query,
    shouldFetch,
  };
}
