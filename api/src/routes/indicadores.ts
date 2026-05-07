import { Router } from 'express';
import { validateCodigoIbge } from '../middleware/validateCodigoIbge';
import { getIndicadores } from '../controllers/indicadoresController';

const router = Router({ mergeParams: true });

// GET /api/v1/municipios/:codigoIbge/indicadores
router.get('/', validateCodigoIbge, getIndicadores);

export default router;
