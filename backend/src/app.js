import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { config } from './config/index.js';
import routes from './routes/index.js';
import { correlationId } from './middleware/authenticate.js';
import { globalRateLimiter } from './middleware/rateLimiter.js';
import { errorHandler } from './middleware/errorHandler.js';
import { oauthService } from './modules/oauth/oauth.service.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: config.corsOrigins, credentials: true }));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(correlationId);
  app.use(globalRateLimiter);

  app.get('/.well-known/oauth-authorization-server', (_req, res) => {
    res.json(oauthService.getMetadata());
  });

  app.use('/api/v1', routes);
  app.use(errorHandler);

  return app;
}
