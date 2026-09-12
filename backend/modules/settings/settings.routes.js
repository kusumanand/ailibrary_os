const express = require('express');
const { authenticate, requireTenant, requirePermission } = require('../../middleware/rbac');
const settingsController = require('./settings.controller');

/**
 * Settings Router
 * Single Responsibility: Defines configuration and policy endpoints for library tenants.
 */
const router = express.Router();
router.use(authenticate, requireTenant);

// Settings Overview & Profile
router.get('/dashboard', requirePermission('TENANT_SETTINGS_VIEW'), (req, res) => settingsController.getDashboard(req, res));
router.get('/', requirePermission('TENANT_SETTINGS_VIEW'), (req, res) => settingsController.getSettings(req, res));
router.patch('/', requirePermission('TENANT_SETTINGS_MANAGE'), (req, res) => settingsController.updateSettings(req, res));
router.put('/', requirePermission('TENANT_SETTINGS_MANAGE'), (req, res) => settingsController.updateSettings(req, res));

// Security & Session Settings
router.get('/security', requirePermission('TENANT_SETTINGS_VIEW'), (req, res) => settingsController.getSecuritySettings(req, res));
router.patch('/security', requirePermission('TENANT_SETTINGS_MANAGE'), (req, res) => settingsController.updateSecuritySettings(req, res));
router.put('/security', requirePermission('TENANT_SETTINGS_MANAGE'), (req, res) => settingsController.updateSecuritySettings(req, res));

// Integration Gateways (Demo & Custom)
router.get('/integrations', requirePermission('TENANT_SETTINGS_VIEW'), (req, res) => settingsController.getIntegrations(req, res));
router.get('/integrations/custom', requirePermission('TENANT_SETTINGS_VIEW'), (req, res) => settingsController.getCustomIntegrations(req, res));
router.get('/integrations/custom/:id', requirePermission('TENANT_SETTINGS_VIEW'), (req, res) => settingsController.getCustomIntegrationById(req, res));
router.post('/integrations/custom', requirePermission('TENANT_SETTINGS_MANAGE'), (req, res) => settingsController.createCustomIntegration(req, res));
router.put('/integrations/custom/:id', requirePermission('TENANT_SETTINGS_MANAGE'), (req, res) => settingsController.updateCustomIntegration(req, res));
router.patch('/integrations/custom/:id/toggle', requirePermission('TENANT_SETTINGS_MANAGE'), (req, res) => settingsController.toggleCustomIntegration(req, res));
router.post('/integrations/custom/:id/test', requirePermission('TENANT_SETTINGS_MANAGE'), (req, res) => settingsController.testCustomIntegration(req, res));
router.delete('/integrations/custom/:id', requirePermission('TENANT_SETTINGS_MANAGE'), (req, res) => settingsController.deleteCustomIntegration(req, res));


// Holiday Management
router.post('/holidays', requirePermission('TENANT_SETTINGS_MANAGE'), (req, res) => settingsController.addHoliday(req, res));
router.delete('/holidays/:date', requirePermission('TENANT_SETTINGS_MANAGE'), (req, res) => settingsController.removeHoliday(req, res));

// Membership Plans
router.get('/membership-plans', requirePermission('MEMBERSHIP_MANAGE'), (req, res) => settingsController.listMembershipPlans(req, res));
router.post('/membership-plans', requirePermission('MEMBERSHIP_MANAGE'), (req, res) => settingsController.createMembershipPlan(req, res));
router.put('/membership-plans/:id', requirePermission('MEMBERSHIP_MANAGE'), (req, res) => settingsController.updateMembershipPlan(req, res));
router.delete('/membership-plans/:id', requirePermission('MEMBERSHIP_MANAGE'), (req, res) => settingsController.deleteMembershipPlan(req, res));

// Backup & Snapshot Export
router.post('/backup/export', requirePermission('AUDIT_LOG_VIEW', 'TENANT_SETTINGS_MANAGE'), (req, res) => settingsController.exportBackup(req, res));

module.exports = router;
