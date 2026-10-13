const express = require('express');
const { authenticate, requireTenant, requirePermission } = require('../../middleware/rbac');
const auditController = require('./audit.controller');

/**
 * Audit Router
 * Single Responsibility: Defines audit HTTP endpoints and maps RBAC middleware.
 */
const router = express.Router();
router.use(authenticate, requireTenant);

router.get('/dashboard', requirePermission('AUDIT_LOG_VIEW', 'AUDIT_VIEW_LIMITED'), (req, res) => auditController.getDashboard(req, res));
router.get('/', requirePermission('AUDIT_LOG_VIEW', 'AUDIT_VIEW_LIMITED'), (req, res) => auditController.listLogs(req, res));
router.get('/sessions', requirePermission('AUDIT_LOG_VIEW'), (req, res) => auditController.listSessions(req, res));
router.delete('/sessions/:id', requirePermission('AUDIT_LOG_VIEW'), (req, res) => auditController.revokeSession(req, res));
router.get('/export/csv', requirePermission('AUDIT_LOG_VIEW'), (req, res) => auditController.exportCsv(req, res));
router.get('/settings', requirePermission('AUDIT_LOG_VIEW'), (req, res) => auditController.getSettings(req, res));
router.patch('/settings', requirePermission('AUDIT_LOG_VIEW'), (req, res) => auditController.updateSettings(req, res));

module.exports = router;
