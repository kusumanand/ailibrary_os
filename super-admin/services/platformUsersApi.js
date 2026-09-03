import { api } from '../lib/api';

/**
 * Platform Users API Service
 * Single Responsibility: Network calls for global cross-tenant platform user directory.
 */
export const platformUsersApi = {
  async getUsers() {
    return await api.get('/platform/users');
  },

  async updateUserStatus(userId, isActive) {
    return await api.patch(`/platform/users/${userId}/status`, { isActive });
  }
};
