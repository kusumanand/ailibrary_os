const express = require('express');
const { authenticate, requireTenant, requirePermission } = require('../../middleware/rbac');
const tenantController = require('./tenant.controller');

/**
 * Tenant Router
 * Single Responsibility: Defines tenant management and organization settings endpoints.
 */
const router = express.Router();
router.use(authenticate, requireTenant);

router.patch('/subscription', requirePermission('SUBSCRIPTION_MANAGE'), (req, res) => tenantController.switchSubscription(req, res));
router.post('/gdpr-delete-request', requirePermission('TENANT_SETTINGS_MANAGE'), (req, res) => tenantController.recordGdprRequest(req, res));
router.post('/backup', requirePermission('TENANT_SETTINGS_MANAGE'), (req, res) => tenantController.triggerBackup(req, res));
router.get('/export', requirePermission('TENANT_SETTINGS_MANAGE'), (req, res) => tenantController.exportData(req, res));

router.get('/settings', requirePermission('TENANT_SETTINGS_VIEW'), (req, res) => tenantController.getSettings(req, res));
router.put('/settings', requirePermission('TENANT_SETTINGS_MANAGE'), (req, res) => tenantController.updateSettings(req, res));

router.get('/profile', requirePermission('TENANT_SETTINGS_VIEW'), (req, res) => tenantController.getProfile(req, res));
router.put('/profile', requirePermission('TENANT_SETTINGS_MANAGE'), (req, res) => tenantController.updateProfile(req, res));

router.get('/circulation-rules', requirePermission('TENANT_SETTINGS_VIEW'), (req, res) => tenantController.getCirculationRules(req, res));
router.put('/circulation-rules', requirePermission('TENANT_SETTINGS_MANAGE'), (req, res) => tenantController.updateCirculationRules(req, res));

router.get('/fine-rules', requirePermission('TENANT_SETTINGS_VIEW'), (req, res) => tenantController.getFineRules(req, res));
router.put('/fine-rules', requirePermission('TENANT_SETTINGS_MANAGE'), (req, res) => tenantController.updateFineRules(req, res));

module.exports = router;
