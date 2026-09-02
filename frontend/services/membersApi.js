import { api } from '../lib/api';

export const membersApi = {
  getMembers: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/members${query ? `?${query}` : ''}`);
  },
  getMemberById: (id) => api.get(`/members/${id}`),
  createMember: (memberData) => api.post('/members', memberData),
  updateMember: (id, memberData) => api.put(`/members/${id}`, memberData),
  deleteMember: (id) => api.delete(`/members/${id}`),
  updateStatus: (id, status) => api.patch(`/members/${id}/status`, { status }),
  adjustWallet: (id, amount, reason) => api.post(`/members/${id}/wallet/adjust`, { amount, reason })
};
