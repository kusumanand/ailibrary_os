const express = require('express');
const { authenticate, requireTenant, requirePermission } = require('../../middleware/rbac');
const analyticsController = require('./analytics.controller');

/**
 * Analytics Router
 * Single Responsibility: Defines analytics endpoints and maps RBAC permissions to controller methods.
 */
const router = express.Router();
router.use(authenticate, requireTenant);

router.get('/overview', requirePermission('REPORT_VIEW'), (req, res) => analyticsController.getOverview(req, res));
router.get('/reports/circulation', requirePermission('REPORT_VIEW'), (req, res) => analyticsController.getCirculationReport(req, res));
router.get('/reports/inventory', requirePermission('REPORT_VIEW'), (req, res) => analyticsController.getInventoryReport(req, res));
router.get('/reports/books-catalog', requirePermission('REPORT_VIEW'), (req, res) => analyticsController.getBooksCatalogReport(req, res));
router.get('/reports/members-directory', requirePermission('REPORT_VIEW'), (req, res) => analyticsController.getMembersReport(req, res));
router.get('/reports/staff-activity', requirePermission('STAFF_VIEW'), (req, res) => analyticsController.getStaffReport(req, res));
router.get('/reports/branch-comparison', requirePermission('BRANCH_VIEW'), (req, res) => analyticsController.getBranchComparisonReport(req, res));
router.get('/reports/digital-library', requirePermission('DIGITAL_LIBRARY_VIEW'), (req, res) => analyticsController.getDigitalReport(req, res));
router.get('/reports/kiosk', requirePermission('REPORT_VIEW'), (req, res) => analyticsController.getKioskReport(req, res));
router.get('/reports/audit', requirePermission('AUDIT_LOG_VIEW'), (req, res) => analyticsController.getAuditReport(req, res));

router.get('/saved', requirePermission('REPORT_VIEW'), (req, res) => analyticsController.getSavedReports(req, res));
router.post('/saved', requirePermission('REPORT_VIEW'), (req, res) => analyticsController.createSavedReport(req, res));
router.get('/scheduled', requirePermission('REPORT_VIEW'), (req, res) => analyticsController.getScheduledReports(req, res));
router.post('/scheduled', requirePermission('REPORT_VIEW'), (req, res) => analyticsController.createScheduledReport(req, res));

router.get('/books', requirePermission('REPORT_VIEW'), (req, res) => analyticsController.getPopularBooks(req, res));
router.get('/insights', requirePermission('AI_INSIGHTS_VIEW'), (req, res) => analyticsController.getInsights(req, res));
router.get('/predictions', requirePermission('AI_INSIGHTS_VIEW'), (req, res) => analyticsController.getPredictions(req, res));
router.post('/ask', requirePermission('REPORT_VIEW'), (req, res) => analyticsController.askAi(req, res));
router.get('/export/csv', requirePermission('REPORT_EXPORT'), (req, res) => analyticsController.exportCsv(req, res));

module.exports = router;
