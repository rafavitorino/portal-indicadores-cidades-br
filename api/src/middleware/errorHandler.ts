import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/AppError';

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
): void {
  // Always log the full error server-side for visibility
  console.error('[ErrorHandler]', err);

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.error,
      message: err.message,
      statusCode: err.statusCode,
    });
    return;
  }

  // Unknown / unexpected error — never expose internals
  res.status(500).json({
    error: 'INTERNAL_ERROR',
    message: 'Ocorreu um erro interno inesperado.',
    statusCode: 500,
  });
}
