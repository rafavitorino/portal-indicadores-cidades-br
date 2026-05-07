/**
 * Tipos TypeScript dos contratos da API
 * Baseados nos contratos JSON definidos no design.md
 */

// ============================================================================
// Tipos de Município
// ============================================================================

/**
 * Sugestão de município retornada pelo endpoint de busca
 */
export interface MunicipioSugestao {
  codigoIbge: string;
  nome: string;
  uf: string;
}

/**
 * Resposta do endpoint de busca de municípios
 * GET /api/v1/municipios/busca?q={query}
 */
export interface BuscaMunicipiosResponse {
  data: MunicipioSugestao[];
  total: number;
}

/**
 * Informações básicas do município
 */
export interface MunicipioInfo {
  codigoIbge: string;
  nome: string;
  uf: string;
}

// ============================================================================
// Tipos de Indicadores
// ============================================================================

/**
 * Ponto de dados na série histórica de um indicador
 */
export interface SerieHistorica {
  ano: number;
  valor: number;
}

/**
 * Indicador com sua série histórica completa
 */
export interface Indicador {
  indicadorId: number;
  nome: string;
  unidade: string;
  fonte: string;
  serieHistorica: SerieHistorica[];
}

/**
 * Categorias de indicadores disponíveis
 */
export type CategoriaIndicador = 'educacao' | 'saude' | 'seguranca' | 'saneamento';

/**
 * Mapa de categorias para arrays de indicadores
 */
export interface CategoriasIndicadores {
  educacao: Indicador[];
  saude: Indicador[];
  seguranca: Indicador[];
  saneamento: Indicador[];
}

/**
 * Resposta do endpoint de indicadores do município
 * GET /api/v1/municipios/:codigoIbge/indicadores
 */
export interface DashboardResponse {
  municipio: MunicipioInfo;
  categorias: CategoriasIndicadores;
}

// ============================================================================
// Tipos de Erro
// ============================================================================

/**
 * Códigos de erro padronizados da API
 */
export type ApiErrorCode =
  | 'INVALID_CODIGO_IBGE'
  | 'INVALID_QUERY'
  | 'MUNICIPIO_NOT_FOUND'
  | 'DATABASE_UNAVAILABLE'
  | 'INTERNAL_ERROR';

/**
 * Estrutura de erro padronizada da API
 */
export interface ApiError {
  error: ApiErrorCode;
  message: string;
  statusCode: number;
}

// ============================================================================
// Tipos de Health Check
// ============================================================================

/**
 * Status do health check
 */
export type HealthStatus = 'ok' | 'degraded';

/**
 * Status de conectividade do banco de dados
 */
export type DatabaseStatus = 'connected' | 'disconnected';

/**
 * Resposta do endpoint de health check
 * GET /api/v1/health
 */
export interface HealthResponse {
  status: HealthStatus;
  database: DatabaseStatus;
  timestamp: string;
  message?: string;
  statusCode?: number;
}
