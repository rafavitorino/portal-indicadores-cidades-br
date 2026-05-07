import axios, { AxiosError } from 'axios';
import type {
  BuscaMunicipiosResponse,
  DashboardResponse,
  HealthResponse,
  ApiError,
} from '@/types/api';

/**
 * Cliente de API para o Portal de Transparência Municipal
 * Todas as requisições vão para o prefixo /api/v1/
 */

// Configuração base do axios
const apiClient = axios.create({
  baseURL: '/api/v1',
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
  },
  timeout: 10000, // 10 segundos
});

// ============================================================================
// Tratamento de Erros
// ============================================================================

/**
 * Extrai o erro da API de uma resposta de erro do axios
 */
function extractApiError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ApiError>;
    
    // Se a API retornou um erro estruturado, use-o
    if (axiosError.response?.data) {
      return axiosError.response.data;
    }
    
    // Caso contrário, crie um erro genérico
    return {
      error: 'INTERNAL_ERROR',
      message: axiosError.message || 'Erro ao comunicar com a API',
      statusCode: axiosError.response?.status || 500,
    };
  }
  
  // Erro desconhecido
  return {
    error: 'INTERNAL_ERROR',
    message: 'Erro desconhecido',
    statusCode: 500,
  };
}

// ============================================================================
// Funções de API
// ============================================================================

/**
 * Busca municípios por nome
 * GET /api/v1/municipios/busca?q={query}
 * 
 * @param query - String de busca (mínimo 3 caracteres)
 * @returns Lista de municípios correspondentes (máximo 10)
 * @throws ApiError se a query for inválida ou houver erro na API
 */
export async function buscarMunicipios(query: string): Promise<BuscaMunicipiosResponse> {
  try {
    const response = await apiClient.get<BuscaMunicipiosResponse>('/municipios/busca', {
      params: { q: query },
    });
    return response.data;
  } catch (error) {
    throw extractApiError(error);
  }
}

/**
 * Busca os indicadores de um município pelo código IBGE
 * GET /api/v1/municipios/:codigoIbge/indicadores
 * 
 * @param codigoIbge - Código IBGE de 7 dígitos do município
 * @returns Dashboard com informações do município e série histórica de indicadores
 * @throws ApiError se o código IBGE for inválido ou o município não for encontrado
 */
export async function buscarIndicadoresMunicipio(
  codigoIbge: string
): Promise<DashboardResponse> {
  try {
    const response = await apiClient.get<DashboardResponse>(
      `/municipios/${codigoIbge}/indicadores`
    );
    return response.data;
  } catch (error) {
    throw extractApiError(error);
  }
}

/**
 * Verifica o status de saúde da API
 * GET /api/v1/health
 * 
 * @returns Status da API e conectividade com o banco de dados
 * @throws ApiError se houver erro ao verificar o status
 */
export async function verificarHealth(): Promise<HealthResponse> {
  try {
    const response = await apiClient.get<HealthResponse>('/health');
    return response.data;
  } catch (error) {
    throw extractApiError(error);
  }
}

// ============================================================================
// Exportações
// ============================================================================

export { apiClient };
export type { ApiError };
