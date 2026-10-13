import { api } from '../lib/api';

/**
 * Digital Library API Service
 * Single Responsibility: Client API calls for digital catalog, DRM reading sessions, personal shelf, device management, bookmarks, notes, highlights, in-book search, AI assist, and licenses.
 */
export const digitalApi = {
  // Dashboard & Analytics
  getDashboard: () => api.get('/digital/dashboard'),
  exportCsv: () => api.get('/digital/export/csv'),

  // Licenses
  getLicenses: () => api.get('/digital/licenses'),
  createLicense: (data) => api.post('/digital/licenses', data),

  // Books Catalog
  getBooks: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/digital/books${query ? `?${query}` : ''}`);
  },
  createBook: (data) => api.post('/digital/books', data),
  updateBook: (bookId, data) => api.put(`/digital/books/${bookId}`, data),
  deleteBook: (bookId) => api.del(`/digital/books/${bookId}`),
  downloadBook: (bookId) => api.get(`/digital/books/${bookId}/download`),
  searchBook: (bookId, query) => api.get(`/digital/books/${bookId}/search?q=${encodeURIComponent(query)}`),

  // Personalization: My Digital Library & Progress
  getMyLibrary: () => api.get('/digital/my-library'),
  getBookProgress: (bookId) => api.get(`/digital/books/${bookId}/progress`),
  saveProgress: (bookId, data) => api.post(`/digital/books/${bookId}/progress`, data),

  // Device Management
  getDevices: () => api.get('/digital/devices'),
  revokeDevice: (deviceId) => api.delete(`/digital/devices/${deviceId}`),

  // Bookmarks
  getBookmarks: (bookId) => api.get(`/digital/books/${bookId}/bookmarks`),
  createBookmark: (bookId, data) => api.post(`/digital/books/${bookId}/bookmarks`, data),
  deleteBookmark: (bookId, bookmarkId) => api.delete(`/digital/books/${bookId}/bookmarks/${bookmarkId}`),

  // Notes
  getNotes: (bookId) => api.get(`/digital/books/${bookId}/notes`),
  createNote: (bookId, data) => api.post(`/digital/books/${bookId}/notes`, data),
  deleteNote: (bookId, noteId) => api.delete(`/digital/books/${bookId}/notes/${noteId}`),

  // Highlights
  getHighlights: (bookId) => api.get(`/digital/books/${bookId}/highlights`),
  createHighlight: (bookId, data) => api.post(`/digital/books/${bookId}/highlights`, data),
  deleteHighlight: (bookId, highlightId) => api.delete(`/digital/books/${bookId}/highlights/${highlightId}`),

  // DRM Reader Sessions & AI Assistant
  createSession: (digitalBookId, deviceMeta = {}) => api.post('/digital/reader/session', { digitalBookId, ...deviceMeta }),
  heartbeatSession: (sessionId, data) => api.post(`/digital/reader/session/${sessionId}/heartbeat`, data),
  endSession: (sessionId) => api.post(`/digital/reader/session/${sessionId}/end`),
  getSessionContent: (sessionId) => api.get(`/digital/reader/session/${sessionId}/content`),
  aiAssist: (sessionId, data) => api.post(`/digital/reader/session/${sessionId}/ai-assist`, data),

  // Active Sessions Management (Admin)
  getActiveSessions: () => api.get('/digital/reader/sessions/active'),
  revokeSession: (sessionId) => api.post(`/digital/reader/session/${sessionId}/revoke`)
};
