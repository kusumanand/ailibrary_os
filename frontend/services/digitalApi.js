import { api } from '../lib/api';

/**
 * Digital Library API Service
 * Single Responsibility: Client API calls for digital catalog, DRM reading sessions, and licenses.
 */
export const digitalApi = {
  getDashboard: () => api.get('/digital/dashboard'),
  getLicenses: () => api.get('/digital/licenses'),
  createLicense: (data) => api.post('/digital/licenses', data),
  getBooks: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/digital/books${query ? `?${query}` : ''}`);
  },
  createBook: (data) => api.post('/digital/books', data),
  createSession: (digitalBookId) => api.post('/digital/reader/session', { digitalBookId }),
  heartbeatSession: (sessionId, data) => api.post(`/digital/reader/session/${sessionId}/heartbeat`, data),
  endSession: (sessionId) => api.post(`/digital/reader/session/${sessionId}/end`),
  getSessionContent: (sessionId) => api.get(`/digital/reader/session/${sessionId}/content`),
  exportCsv: () => api.get('/digital/export/csv')
};
