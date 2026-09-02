import { api } from '../lib/api';

export const booksApi = {
  getBooks: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/books${query ? `?${query}` : ''}`);
  },
  getBookById: (id) => api.get(`/books/${id}`),
  createBook: (bookData) => api.post('/books', bookData),
  updateBook: (id, bookData) => api.put(`/books/${id}`, bookData),
  deleteBook: (id) => api.delete(`/books/${id}`),
  getCopies: (bookId) => api.get(`/books/${bookId}/copies`),
  addCopies: (bookId, copyData) => api.post(`/books/${bookId}/copies`, copyData),
  updateCopy: (copyId, copyData) => api.put(`/books/copies/${copyId}`, copyData),
  deleteCopy: (bookId, copyId) => api.delete(`/books/${bookId}/copies/${copyId}`),
  getBarcodes: (bookId) => api.get(`/books/${bookId}/barcodes`),
  lookupBarcode: (barcode) => api.get(`/books/copies/lookup/${encodeURIComponent(barcode)}`),
  getDashboardMetrics: () => api.get('/books/dashboard'),
  exportCsv: () => api.get('/books/export/csv')
};
