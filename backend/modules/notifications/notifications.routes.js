const express = require('express');
const { authenticate, requireTenant, requirePermission } = require('../../middleware/rbac');
const notificationsController = require('./notifications.controller');

/**
 * Notifications Router
 * Single Responsibility: Defines notification HTTP endpoints and maps RBAC permissions.
 */
const router = express.Router();
router.use(authenticate, requireTenant);

router.get('/unread-count', (req, res) => notificationsController.getUnreadCount(req, res));
router.get('/', (req, res) => notificationsController.listNotifications(req, res));
router.post('/', requirePermission('REPORT_VIEW'), (req, res) => notificationsController.sendNotification(req, res));
router.patch('/:id/read', (req, res) => notificationsController.markAsRead(req, res));
router.patch('/read-all', (req, res) => notificationsController.markAllAsRead(req, res));
router.delete('/:id', (req, res) => notificationsController.deleteNotification(req, res));

router.post('/batch-overdue', requirePermission('REPORT_VIEW'), (req, res) => notificationsController.sendBatchOverdue(req, res));
router.post('/overdue-reminder', requirePermission('CIRCULATION_VIEW'), (req, res) => notificationsController.sendOverdueReminder(req, res));

router.get('/preferences', (req, res) => notificationsController.getPreferences(req, res));
router.patch('/preferences', (req, res) => notificationsController.updatePreferences(req, res));

router.get('/templates', requirePermission('REPORT_VIEW'), (req, res) => notificationsController.getTemplates(req, res));
router.post('/templates/preview', requirePermission('REPORT_VIEW'), (req, res) => notificationsController.renderPreview(req, res));

router.get('/providers', requirePermission('REPORT_VIEW'), (req, res) => notificationsController.getProviders(req, res));
router.get('/providers/verify', requirePermission('REPORT_VIEW'), (req, res) => notificationsController.verifyProvider(req, res));
router.post('/providers/verify', requirePermission('REPORT_VIEW'), (req, res) => notificationsController.verifyProvider(req, res));
router.post('/providers/test', requirePermission('REPORT_VIEW'), (req, res) => notificationsController.testProvider(req, res));

router.get('/delivery-logs', requirePermission('REPORT_VIEW'), (req, res) => notificationsController.getDeliveryLogs(req, res));

module.exports = router;
