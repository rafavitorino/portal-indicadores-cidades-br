import { Router } from 'express';
import { busca } from '../controllers/municipiosController';

const router = Router();

// GET /api/v1/municipios/busca?q={query}
router.get('/busca', busca);

export default router;
