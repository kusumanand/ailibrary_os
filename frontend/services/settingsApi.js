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

  // Third-Party Integrations
  getIntegrations: () => api.get('/settings/integrations'),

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
