const express = require('express');
const { authenticate, requireRole, requirePermission } = require('../../middleware/rbac');
const platformTenantsController = require('./platform-tenants.controller');

/**
 * Platform Tenants Router
 * Single Responsibility: Defines platform administration endpoints with super_admin security.
 */
const router = express.Router();
router.use(authenticate, requireRole('super_admin'));

router.get('/', requirePermission('TENANT_MANAGEMENT'), (req, res) => platformTenantsController.listTenants(req, res));
router.get('/metrics', (req, res) => platformTenantsController.getMetrics(req, res));
router.get('/users', (req, res) => platformTenantsController.listUsers(req, res));
router.patch('/users/:id/status', (req, res) => platformTenantsController.updateUserStatus(req, res));

router.post('/', requirePermission('TENANT_MANAGEMENT'), (req, res) => platformTenantsController.createTenant(req, res));
router.get('/:id', requirePermission('TENANT_MANAGEMENT'), (req, res) => platformTenantsController.getTenantDetails(req, res));
router.delete('/:id', requirePermission('TENANT_MANAGEMENT'), (req, res) => platformTenantsController.deleteTenant(req, res));
router.post('/:id/reset-admin-password', requirePermission('TENANT_MANAGEMENT'), (req, res) => platformTenantsController.resetAdminPassword(req, res));
router.put('/:id/plan', (req, res) => platformTenantsController.updatePlan(req, res));
router.patch('/:id/suspend', requirePermission('TENANT_MANAGEMENT'), (req, res) => platformTenantsController.suspendTenant(req, res));
router.patch('/:id/activate', requirePermission('TENANT_MANAGEMENT'), (req, res) => platformTenantsController.activateTenant(req, res));

router.get('/plans', (req, res) => platformTenantsController.getSubscriptionPlans(req, res));
router.put('/plans/:tier', (req, res) => platformTenantsController.updateSubscriptionPlan(req, res));

router.get('/health', (req, res) => platformTenantsController.getHealth(req, res));

module.exports = router;
