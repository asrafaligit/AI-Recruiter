import { createApp } from './app.js';
import { config } from './config/index.js';
import { connectDatabase } from './config/database.js';
import { logger } from './utils/logger.js';

const app = createApp();

async function start() {
  try {
    await connectDatabase();

    app.listen(config.port, () => {
      logger.info(`API server running on port ${config.port}`, {
        env: config.nodeEnv,
        url: config.apiBaseUrl,
      });
    });
  } catch (err) {
    logger.error('Failed to start server', { error: err.message });
    process.exit(1);
  }
}

start();
