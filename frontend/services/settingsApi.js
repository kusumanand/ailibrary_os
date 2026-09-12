import { api } from '../lib/api';

/**
 * Settings API Client
 * Single Responsibility: Centralized network communication for library tenant settings,
 * security configurations, holidays, membership tiers, and backup dumps.
 */
export const settingsApi = {
  // Core Tenant Settings
  getSettings: () => api.get('/settings'),
  updateSettings: (settingsData) => api.patch('/settings', settingsData),

  // Settings Dashboard Metrics
  getDashboard: () => api.get('/settings/dashboard'),

  // Security & Session Settings
  getSecuritySettings: () => api.get('/settings/security'),
  updateSecuritySettings: (securityData) => api.patch('/settings/security', securityData),

  // Third-Party Integrations (Demo & Custom)
  getIntegrations: () => api.get('/settings/integrations'),
  getCustomIntegrations: () => api.get('/settings/integrations/custom'),
  getCustomIntegrationById: (id) => api.get(`/settings/integrations/custom/${id}`),
  createCustomIntegration: (data) => api.post('/settings/integrations/custom', data),
  updateCustomIntegration: (id, data) => api.put(`/settings/integrations/custom/${id}`, data),
  toggleCustomIntegration: (id, isEnabled) => api.patch(`/settings/integrations/custom/${id}/toggle`, { isEnabled }),
  testCustomIntegration: (id) => api.post(`/settings/integrations/custom/${id}/test`, {}),
  deleteCustomIntegration: (id) => api.del(`/settings/integrations/custom/${id}`),


  // Holiday Calendar
  addHoliday: (holidayData) => api.post('/settings/holidays', holidayData),
  removeHoliday: (date) => api.del(`/settings/holidays/${date}`),

  // Membership Plans
  getMembershipPlans: () => api.get('/settings/membership-plans'),
  createMembershipPlan: (planData) => api.post('/settings/membership-plans', planData),
  updateMembershipPlan: (id, planData) => api.put(`/settings/membership-plans/${id}`, planData),
  deleteMembershipPlan: (id) => api.delete(`/settings/membership-plans/${id}`),

  // Backup & Snapshot Export
  exportBackup: () => api.post('/settings/backup/export', {})
};
