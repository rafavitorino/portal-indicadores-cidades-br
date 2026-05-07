// express-async-errors must be imported before express to patch async route handlers
import 'express-async-errors';
import dotenv from 'dotenv';

dotenv.config();

import express, { Request, Response, NextFunction } from 'express';
import municipiosRouter from './routes/municipios';
import indicadoresRouter from './routes/indicadores';
import healthRouter from './routes/health';
import { errorHandler } from './middleware/errorHandler';

const app = express();

app.use(express.json());

// Ensure all JSON responses include charset=utf-8
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  next();
});

// Routes
app.use('/api/v1/municipios', municipiosRouter);
app.use('/api/v1/municipios/:codigoIbge/indicadores', indicadoresRouter);
app.use('/api/v1/health', healthRouter);

// Global error handler — must be registered last
app.use(errorHandler);

const PORT = parseInt(process.env.PORT ?? '3000', 10);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

export { app };
