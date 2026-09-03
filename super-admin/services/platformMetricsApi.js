import { api } from '../lib/api';

/**
 * Platform Metrics API Service
 * Single Responsibility: Network calls for global aggregate KPIs and tenant performance statistics.
 */
export const platformMetricsApi = {
  async getMetrics() {
    return await api.get('/platform/metrics');
  }
};
