'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAutocompleteMunicipios } from '@/hooks/useAutocompleteMunicipios';
import { SuggestionList } from './SuggestionList';
import type { MunicipioSugestao } from '@/types/api';
import styles from './AutocompleteInput.module.css';

/**
 * Campo de busca de municípios com autocomplete
 * 
 * - Aceita entrada no formato "Nome da Cidade - UF"
 * - Debounce de 300ms (implementado no hook)
 * - Busca ativada apenas com 3+ caracteres
 * - Ao selecionar: armazena codigoIbge e navega para /municipio/[codigoIbge]
 * - Ao limpar: reseta estado e oculta sugestões
 */
export function AutocompleteInput() {
  const [searchTerm, setSearchTerm] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedMunicipio, setSelectedMunicipio] = useState<MunicipioSugestao | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const { data, isLoading, shouldFetch } = useAutocompleteMunicipios(searchTerm);

  // Fecha sugestões ao clicar fora
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Mostra sugestões quando há busca ativa
  useEffect(() => {
    if (shouldFetch && searchTerm.trim().length >= 3) {
      setShowSuggestions(true);
    }
  }, [shouldFetch, searchTerm]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);

    // Se limpar o campo, reseta o estado
    if (value.trim() === '') {
      setSelectedMunicipio(null);
      setShowSuggestions(false);
    }
  };

  const handleSelect = (municipio: MunicipioSugestao) => {
    // Armazena o município selecionado
    setSelectedMunicipio(municipio);
    
    // Atualiza o campo com o nome formatado
    setSearchTerm(`${municipio.nome} - ${municipio.uf}`);
    
    // Oculta as sugestões
    setShowSuggestions(false);
    
    // Navega para a página do município
    router.push(`/municipio/${municipio.codigoIbge}`);
  };

  const handleClear = () => {
    setSearchTerm('');
    setSelectedMunicipio(null);
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  const suggestions = data?.data || [];
  const showEmptyMessage = shouldFetch && !isLoading && suggestions.length === 0;

  return (
    <div className={styles.container} ref={containerRef}>
      <div className={styles.inputWrapper}>
        <input
          ref={inputRef}
          type="text"
          className={styles.input}
          placeholder="Digite o nome da cidade (ex: São Paulo - SP)"
          value={searchTerm}
          onChange={handleInputChange}
          onFocus={() => {
            if (shouldFetch) {
              setShowSuggestions(true);
            }
          }}
        />
        {searchTerm && (
          <button
            type="button"
            className={styles.clearButton}
            onClick={handleClear}
            aria-label="Limpar busca"
          >
            ✕
          </button>
        )}
      </div>

      {showSuggestions && (
        <SuggestionList
          suggestions={suggestions}
          onSelect={handleSelect}
          isLoading={isLoading}
          showEmptyMessage={showEmptyMessage}
        />
      )}
    </div>
  );
}
