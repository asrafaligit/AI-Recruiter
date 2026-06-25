import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const serviceRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const resolveFromServiceRoot = (path) => resolve(serviceRoot, path);

const required = ['MONGODB_URI', 'API_BASE_URL', 'JWT_ISSUER', 'JWT_AUDIENCE'];

for (const key of required) {
  if (!process.env[key]) {
    console.warn(`Warning: ${key} is not set`);
  }
}

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 4000,
  apiBaseUrl: process.env.API_BASE_URL || 'http://localhost:4000',
  frontendBaseUrl: process.env.FRONTEND_BASE_URL || 'http://localhost:3000',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/airecruiter',
  jwtPrivateKeyPath: resolveFromServiceRoot(process.env.JWT_PRIVATE_KEY_PATH || './keys/private.pem'),
  jwtPublicKeyPath: resolveFromServiceRoot(process.env.JWT_PUBLIC_KEY_PATH || './keys/public.pem'),
  jwtAccessExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
  jwtRefreshExpiry: process.env.JWT_REFRESH_EXPIRY || '7d',
  jwtIssuer: process.env.JWT_ISSUER || 'http://localhost:4000',
  jwtAudience: process.env.JWT_AUDIENCE || 'airecruiter-api',
  mcpJwtAudience: process.env.MCP_JWT_AUDIENCE || 'mcp-server',
  aiServiceUrl: process.env.AI_SERVICE_URL || 'http://localhost:8000',
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:3000,http://localhost:5173').split(','),
};
