import { api } from '../lib/api';

export const erpApi = {
  getVendors: () => api.get('/erp/vendors'),
  createVendor: (data) => api.post('/erp/vendors', data),
  updateVendor: (id, data) => api.put(`/erp/vendors/${id}`, data),
  deleteVendor: (id) => api.delete(`/erp/vendors/${id}`),
  getPurchaseOrders: () => api.get('/erp/purchase-orders'),
  createPurchaseOrder: (data) => api.post('/erp/purchase-orders', data),
  updatePurchaseOrderStatus: (id, status) => api.patch(`/erp/purchase-orders/${id}/status`, { status }),
  getBudgets: () => api.get('/erp/budgets'),
  createBudget: (data) => api.post('/erp/budgets', data),
  updateBudget: (id, data) => api.put(`/erp/budgets/${id}`, data)
};
