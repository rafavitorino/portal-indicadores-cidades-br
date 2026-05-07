import pool from '../db/connection';
import { databaseUnavailable } from '../errors/AppError';

export interface MunicipioInfo {
  codigoIbge: string;
  nome: string;
  uf: string;
}

export interface SerieHistoricaItem {
  ano: number;
  valor: number;
}

export interface IndicadorComSerie {
  indicadorId: number;
  nome: string;
  unidade: string;
  fonte: string;
  serieHistorica: SerieHistoricaItem[];
}

export type Categoria = 'educacao' | 'saude' | 'seguranca' | 'saneamento';

export interface DashboardResponse {
  municipio: MunicipioInfo;
  categorias: Record<Categoria, IndicadorComSerie[]>;
}

export async function getMunicipioByCodigoIbge(codigoIbge: string): Promise<MunicipioInfo | null> {
  try {
    const [rows] = await pool.execute<any[]>(
      `SELECT codigo_ibge AS codigoIbge, nome, uf
       FROM municipios
       WHERE codigo_ibge = ?`,
      [codigoIbge]
    );
    if ((rows as any[]).length === 0) {
      return null;
    }
    return (rows as any[])[0] as MunicipioInfo;
  } catch (err: any) {
    if (isConnectionError(err)) {
      throw databaseUnavailable();
    }
    throw err;
  }
}

export async function getIndicadoresByCodigoIbge(codigoIbge: string): Promise<DashboardResponse> {
  let municipio: MunicipioInfo | null;
  try {
    municipio = await getMunicipioByCodigoIbge(codigoIbge);
  } catch (err) {
    throw err;
  }

  if (!municipio) {
    // Return null to let the controller handle the 404
    return null as unknown as DashboardResponse;
  }

  try {
    const [rows] = await pool.execute<any[]>(
      `SELECT
         i.id          AS indicadorId,
         i.nome        AS nome,
         i.categoria   AS categoria,
         i.unidade     AS unidade,
         i.fonte       AS fonte,
         f.ano         AS ano,
         f.valor       AS valor
       FROM fatos_indicadores f
       JOIN indicadores i ON i.id = f.indicador_id
       WHERE f.codigo_ibge = ?
       ORDER BY i.categoria, i.id, f.ano`,
      [codigoIbge]
    );

    const categorias: Record<Categoria, IndicadorComSerie[]> = {
      educacao: [],
      saude: [],
      seguranca: [],
      saneamento: [],
    };

    // Group rows by indicador within each category
    const indicadorMap = new Map<number, IndicadorComSerie & { categoria: Categoria }>();

    for (const row of rows as any[]) {
      const id: number = row.indicadorId;
      if (!indicadorMap.has(id)) {
        indicadorMap.set(id, {
          indicadorId: id,
          nome: row.nome,
          unidade: row.unidade,
          fonte: row.fonte,
          categoria: row.categoria as Categoria,
          serieHistorica: [],
        });
      }
      indicadorMap.get(id)!.serieHistorica.push({
        ano: Number(row.ano),
        valor: Number(row.valor),
      });
    }

    for (const indicador of indicadorMap.values()) {
      const { categoria, ...rest } = indicador;
      if (categorias[categoria] !== undefined) {
        categorias[categoria].push(rest);
      }
    }

    return { municipio, categorias };
  } catch (err: any) {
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
