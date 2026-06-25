import { tenantStorage } from '../config/database.js';

export function getTenant() {
  return tenantStorage.getStore();
}
