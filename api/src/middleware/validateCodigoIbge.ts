import { Request, Response, NextFunction } from 'express';
import { invalidCodigoIbge } from '../errors/AppError';

const CODIGO_IBGE_REGEX = /^\d{7}$/;

export function validateCodigoIbge(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const { codigoIbge } = req.params;

  if (!CODIGO_IBGE_REGEX.test(codigoIbge)) {
    next(invalidCodigoIbge());
    return;
  }

  next();
}
