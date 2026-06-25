import mongoose from 'mongoose';
import { AsyncLocalStorage } from 'async_hooks';
import { config } from './index.js';
import { logger } from '../utils/logger.js';

export const tenantStorage = new AsyncLocalStorage();

export async function connectDatabase() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(config.mongodbUri);
  logger.info('MongoDB connected');
}

export function tenantFilter(organizationId) {
  return { organizationId };
}
