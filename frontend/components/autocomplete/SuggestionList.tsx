import type { MunicipioSugestao } from '@/types/api';
import styles from './SuggestionList.module.css';

interface SuggestionListProps {
  suggestions: MunicipioSugestao[];
  onSelect: (municipio: MunicipioSugestao) => void;
  isLoading: boolean;
  showEmptyMessage: boolean;
}

/**
 * Lista de sugestões de municípios
 * 
 * - Renderiza até 10 sugestões no formato "Nome - UF"
 * - Exibe mensagem "Nenhum município encontrado" quando vazio
 * - Exibe loading state durante busca
 */
export function SuggestionList({
  suggestions,
  onSelect,
  isLoading,
  showEmptyMessage,
}: SuggestionListProps) {
  if (isLoading) {
    return (
      <ul className={styles.list}>
        <li className={styles.loading}>Buscando...</li>
      </ul>
    );
  }

  if (showEmptyMessage && suggestions.length === 0) {
    return (
      <ul className={styles.list}>
        <li className={styles.empty}>Nenhum município encontrado</li>
      </ul>
    );
  }

  if (suggestions.length === 0) {
    return null;
  }

  return (
    <ul className={styles.list}>
      {suggestions.slice(0, 10).map((municipio) => (
        <li
          key={municipio.codigoIbge}
          className={styles.item}
          onClick={() => onSelect(municipio)}
        >
          {municipio.nome} - {municipio.uf}
        </li>
      ))}
    </ul>
  );
}
