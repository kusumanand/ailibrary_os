const express = require('express');
const { authenticate, requireTenant, requirePermission, requireFeature } = require('../../middleware/rbac');
const controller = require('./erp.controller');
const budgetsRouter = require('../../routes/erp/budgets.routes');

const router = express.Router();

router.use(authenticate, requireTenant);

// 1. Dashboard Metrics & Telemetry
router.get(
  '/dashboard',
  requirePermission('VENDOR_VIEW'),
  requireFeature('VENDOR_MANAGEMENT'),
  (req, res) => controller.getDashboard(req, res)
);

// 2. Publishers & Vendors
router.get(
  ['/publishers', '/vendors', '/'],
  requirePermission('VENDOR_VIEW'),
  requireFeature('VENDOR_MANAGEMENT'),
  (req, res) => controller.listPublishers(req, res)
);

router.post(
  ['/publishers', '/vendors'],
  requirePermission('VENDOR_MANAGE'),
  requireFeature('VENDOR_MANAGEMENT'),
  (req, res) => controller.createPublisher(req, res)
);

// 3. Acquisition Requests
router.get(
  '/acquisitions',
  requirePermission('VENDOR_VIEW'),
  requireFeature('VENDOR_MANAGEMENT'),
  (req, res) => controller.listAcquisitions(req, res)
);

router.post(
  '/acquisitions',
  requirePermission('VENDOR_VIEW'),
  requireFeature('VENDOR_MANAGEMENT'),
  (req, res) => controller.createAcquisition(req, res)
);

router.post(
  '/acquisitions/:id/approve',
  requirePermission('VENDOR_MANAGE'),
  requireFeature('VENDOR_MANAGEMENT'),
  (req, res) => controller.approveAcquisition(req, res)
);

// 4. Purchase Orders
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

// 5. Budgets Sub-Router
router.use('/budgets', budgetsRouter);

// 6. Goods Receiving
router.post(
  '/receiving',
  requirePermission('VENDOR_MANAGE'),
  requireFeature('VENDOR_MANAGEMENT'),
  (req, res) => controller.receiveShipment(req, res)
);

// 7. Invoices & 3-Way Match
router.get(
  '/invoices',
  requirePermission('VENDOR_VIEW'),
  requireFeature('VENDOR_MANAGEMENT'),
  (req, res) => controller.listInvoices(req, res)
);

router.post(
  '/invoices',
  requirePermission('VENDOR_MANAGE'),
  requireFeature('VENDOR_MANAGEMENT'),
  (req, res) => controller.createInvoice(req, res)
);

// 8. Export CSV
router.get(
  '/export/csv',
  requirePermission('VENDOR_VIEW'),
  (req, res) => controller.exportCsv(req, res)
);

module.exports = router;
