import { api } from '../lib/api';

/**
 * Platform Tenants API Service
 * Single Responsibility: Network calls and payload serialization for Tenant governance.
 */
export const platformTenantsApi = {
  async getTenants() {
    return await api.get('/platform/tenants');
  },

  async createTenant(data) {
    return await api.post('/platform/tenants', data);
  },

  async updateTenantPlan(tenantId, planTier) {
    return await api.put(`/platform/${tenantId}/plan`, { planTier });
  },

  async suspendTenant(tenantId) {
    return await api.patch(`/platform/${tenantId}/suspend`);
  },

  async activateTenant(tenantId) {
    return await api.patch(`/platform/${tenantId}/activate`);
  }
};
