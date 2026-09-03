import { api } from '../lib/api';

/**
 * Platform Plans API Service
 * Single Responsibility: Network calls for platform-wide subscription tier configuration.
 */
export const platformPlansApi = {
  async getPlans() {
    return await api.get('/platform/plans');
  },

  async updatePlan(tier, planData) {
    return await api.put(`/platform/plans/${tier}`, planData);
  }
};
