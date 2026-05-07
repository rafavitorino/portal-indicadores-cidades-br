import { Request, Response } from 'express';
import { invalidQuery } from '../errors/AppError';
import { buscarMunicipios } from '../services/municipiosService';

export async function busca(req: Request, res: Response): Promise<void> {
  const q = req.query.q as string | undefined;

  if (!q || q.length < 3) {
    throw invalidQuery();
  }

  const data = await buscarMunicipios(q);

  res.status(200).json({ data, total: data.length });
}
