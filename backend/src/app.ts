import express from 'express';
import cors from 'cors';
import apiRoutes from './routes/index.js';
import { setupSwagger } from './shared/config/swagger.js';
import { devApiLoggerMiddleware } from './shared/middlewares/dev_api_logger_middleware.js';
import { errorHandler } from './shared/middlewares/error_handler.js';

const app = express();

app.use(cors());
app.use(express.json());
app.use(devApiLoggerMiddleware);

setupSwagger(app);

app.get('/api', (_req, res) => {
  res.status(200).json({ message: 'Oppus API' });
});

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api', apiRoutes);

app.use((_req, res) => {
  res.status(404).json({ message: 'Rota não encontrada' });
});

app.use(errorHandler);

export default app;
