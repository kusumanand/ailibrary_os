import { api } from '../lib/api';

/**
 * Platform Health API Service
 * Single Responsibility: Network calls for database connection, latency, and system health status.
 */
export const platformHealthApi = {
  async getHealth() {
    return await api.get('/platform/health');
  }
};
