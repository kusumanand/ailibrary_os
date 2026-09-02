import { api } from '../lib/api';

export const circulationApi = {
  getCirculationRecords: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/circulation${query ? `?${query}` : ''}`);
  },
  issueBook: (data) => api.post('/circulation/issue', data),
  returnBook: (data) => api.post('/circulation/return', data),
  renewBook: (id) => api.post(`/circulation/renew/${id}`, {}),
  getOverdueRecords: () => api.get('/circulation/overdue'),
  getReservations: () => api.get('/reservations'),
  createReservation: (data) => api.post('/reservations', data),
  cancelReservation: (id) => api.delete(`/reservations/${id}`)
};
