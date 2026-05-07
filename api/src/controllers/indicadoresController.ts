import { Request, Response } from 'express';
import { municipioNotFound } from '../errors/AppError';
import { getIndicadoresByCodigoIbge } from '../services/indicadoresService';
import * as cacheService from '../cache/cacheService';
import { DashboardResponse } from '../services/indicadoresService';

export async function getIndicadores(req: Request, res: Response): Promise<void> {
  const { codigoIbge } = req.params;

  // Check cache first
  const cacheKey = cacheService.indicadoresCacheKey(codigoIbge);
  const cached = cacheService.get<DashboardResponse>(cacheKey);
  if (cached) {
    res.status(200).json(cached);
    return;
  }

  const result = await getIndicadoresByCodigoIbge(codigoIbge);

  if (!result) {
    throw municipioNotFound(codigoIbge);
  }

  // Store in cache
  cacheService.set(cacheKey, result);

  res.status(200).json(result);
}
