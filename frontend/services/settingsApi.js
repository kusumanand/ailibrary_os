import { api } from '../lib/api';

export const settingsApi = {
  getSettings: () => api.get('/settings'),
  updateSettings: (settingsData) => api.put('/settings', settingsData),
  getDashboard: () => api.get('/settings/dashboard'),
  getIntegrations: () => api.get('/settings/integrations'),
  addHoliday: (holidayData) => api.post('/settings/holidays', holidayData),
  removeHoliday: (date) => api.del(`/settings/holidays/${date}`),
  getMembershipPlans: () => api.get('/settings/membership-plans'),
  createMembershipPlan: (planData) => api.post('/settings/membership-plans', planData),
  updateMembershipPlan: (id, planData) => api.put(`/settings/membership-plans/${id}`, planData),
  deleteMembershipPlan: (id) => api.delete(`/settings/membership-plans/${id}`),
  exportBackup: () => api.post('/settings/backup/export', {})
};
