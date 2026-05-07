import pool from '../db/connection';
import { databaseUnavailable } from '../errors/AppError';

export interface MunicipioSugestao {
  codigoIbge: string;
  nome: string;
  uf: string;
}

export async function buscarMunicipios(query: string): Promise<MunicipioSugestao[]> {
  try {
    const [rows] = await pool.execute<any[]>(
      `SELECT codigo_ibge AS codigoIbge, nome, uf
       FROM municipios
       WHERE nome LIKE ?
       ORDER BY nome
       LIMIT 10`,
      [`%${query}%`]
    );
    return rows as MunicipioSugestao[];
  } catch (err: any) {
    // Treat connection/network errors as database unavailable
    if (isConnectionError(err)) {
      throw databaseUnavailable();
    }
    throw err;
  }
}

function isConnectionError(err: any): boolean {
  const connectionCodes = [
    'ECONNREFUSED',
    'ENOTFOUND',
    'ETIMEDOUT',
    'ECONNRESET',
    'ER_ACCESS_DENIED_ERROR',
    'PROTOCOL_CONNECTION_LOST',
    'POOL_CLOSED',
  ];
  return (
    connectionCodes.includes(err?.code) ||
    connectionCodes.includes(err?.errno) ||
    err?.fatal === true
  );
}
