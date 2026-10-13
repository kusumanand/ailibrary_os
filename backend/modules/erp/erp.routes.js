const express = require('express');
const { authenticate, requireTenant, requirePermission, requireFeature } = require('../../middleware/rbac');
const controller = require('./erp.controller');
const budgetsRouter = require('./budgets.routes');

const router = express.Router();

router.use(authenticate, requireTenant);

// 1. Dashboard Metrics & Telemetry
router.get(
  '/dashboard',
  requirePermission('VENDOR_VIEW'),
  requireFeature('VENDOR_MANAGEMENT'),
  (req, res) => controller.getDashboard(req, res)
);

// 2. Vendors (and Publisher aliases for backward compatibility)
router.get(
  ['/vendors', '/publishers'],
  requirePermission('VENDOR_VIEW'),
  requireFeature('VENDOR_MANAGEMENT'),
  (req, res) => controller.listVendors(req, res)
);

router.post(
  ['/vendors', '/publishers'],
  requirePermission('VENDOR_MANAGE'),
  requireFeature('VENDOR_MANAGEMENT'),
  (req, res) => controller.createVendor(req, res)
);

router.get(
  '/vendors/:id',
  requirePermission('VENDOR_VIEW'),
  requireFeature('VENDOR_MANAGEMENT'),
  (req, res) => controller.getVendorById(req, res)
);

router.put(
  '/vendors/:id',
  requirePermission('VENDOR_MANAGE'),
  requireFeature('VENDOR_MANAGEMENT'),
  (req, res) => controller.updateVendor(req, res)
);

router.delete(
  '/vendors/:id',
  requirePermission('VENDOR_MANAGE'),
  requireFeature('VENDOR_MANAGEMENT'),
  (req, res) => controller.deleteVendor(req, res)
);

// 3. Purchase Orders
router.get(
  '/purchase-orders',
  requirePermission('PURCHASE_ORDER_MANAGE'),
  requireFeature('PURCHASE_ORDERS'),
  (req, res) => controller.listPurchaseOrders(req, res)
);

router.post(
  '/purchase-orders',
  requirePermission('PURCHASE_ORDER_MANAGE'),
  requireFeature('PURCHASE_ORDERS'),
  (req, res) => controller.createPurchaseOrder(req, res)
);

router.get(
  '/purchase-orders/:id',
  requirePermission('PURCHASE_ORDER_MANAGE'),
  requireFeature('PURCHASE_ORDERS'),
  (req, res) => controller.getPurchaseOrderById(req, res)
);

router.patch(
  '/purchase-orders/:id/status',
  requirePermission('PURCHASE_ORDER_MANAGE'),
  requireFeature('PURCHASE_ORDERS'),
  (req, res) => controller.updatePoStatus(req, res)
);

router.post(
  '/purchase-orders/:id/receive',
  requirePermission('VENDOR_MANAGE'),
  requireFeature('VENDOR_MANAGEMENT'),
  (req, res) => controller.receiveShipment(req, res)
);

// 4. Goods Receiving Direct Route
router.post(
  '/receiving',
  requirePermission('VENDOR_MANAGE'),
  requireFeature('VENDOR_MANAGEMENT'),
  (req, res) => controller.receiveShipment(req, res)
);

// 5. Budgets Sub-Router
router.use('/budgets', budgetsRouter);

// 6. Export CSV
router.get(
  '/export/csv',
  requirePermission('VENDOR_VIEW'),
  (req, res) => controller.exportCsv(req, res)
);

module.exports = router;
