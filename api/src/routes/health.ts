import { Router, Request, Response } from 'express';
import { testConnection } from '../db/connection';

const router = Router();

// GET /api/v1/health
router.get('/', async (_req: Request, res: Response) => {
  try {
    await testConnection();
    res.status(200).json({
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({
      status: 'degraded',
      database: 'disconnected',
      message: 'Banco de dados indisponível.',
      statusCode: 503,
    });
  }
});

export default router;
