const express = require('express');
const { authenticate, requireTenant, requirePermission } = require('../../middleware/rbac');
const paymentsController = require('./payments.controller');

/**
 * Payments Router
 * Single Responsibility: Defines payment gateway endpoints, authentication middleware, and webhook handlers.
 */
const router = express.Router();

// Public / Onboarding Endpoints
router.post('/register-init', (req, res, next) => paymentsController.registerInit(req, res, next));
router.get('/plans', (req, res, next) => paymentsController.getPlans(req, res, next));
router.post(['/order', '/create-order'], (req, res, next) => paymentsController.createOrder(req, res, next));
router.post('/verify', (req, res, next) => paymentsController.verify(req, res, next));
router.post('/retry', (req, res, next) => paymentsController.retry(req, res, next));
router.post('/cancel', (req, res, next) => paymentsController.cancel(req, res, next));
router.post('/webhook', express.raw({ type: 'application/json' }), (req, res, next) => paymentsController.webhook(req, res, next));

// Tenant Onboarding & Activation
router.post('/tenant/initiate', (req, res, next) => paymentsController.initiateTenant(req, res, next));
router.post('/tenant/verify', (req, res, next) => paymentsController.verifyTenant(req, res, next));

// Authenticated Endpoints
router.get('/history', authenticate, requireTenant, (req, res, next) => paymentsController.getHistory(req, res, next));
router.get('/admin/all', authenticate, requireTenant, requirePermission('SUBSCRIPTION_VIEW', 'REPORT_VIEW'), (req, res, next) => paymentsController.getAdminAll(req, res, next));
router.get('/:id', authenticate, requireTenant, (req, res, next) => paymentsController.getReceipt(req, res, next));

module.exports = router;
