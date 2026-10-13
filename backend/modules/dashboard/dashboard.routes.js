const express = require('express');
const { authenticate, requireTenant, requirePermission, requireFeature } = require('../../middleware/rbac');
const dashboardController = require('./dashboard.controller');

/**
 * Dashboard Router
 * Single Responsibility: Defines consolidated dashboard endpoints and telemetry feeds.
 */
const router = express.Router();
router.use(authenticate, requireTenant);

router.get(['/', '/overview'], (req, res) => dashboardController.getOverview(req, res));
router.get('/circulation', requirePermission('CIRCULATION_VIEW'), (req, res) => dashboardController.getCirculation(req, res));
router.get('/members', requirePermission('MEMBER_VIEW'), (req, res) => dashboardController.getMembers(req, res));
router.get('/inventory', requirePermission('INVENTORY_VIEW', 'BOOK_VIEW'), (req, res) => dashboardController.getInventory(req, res));
router.get('/branches', requirePermission('BRANCH_VIEW'), (req, res) => dashboardController.getBranches(req, res));
router.get('/staff', requirePermission('STAFF_VIEW'), (req, res) => dashboardController.getStaff(req, res));
router.get('/guests', requirePermission('GUEST_VIEW', 'GUEST_MANAGE'), (req, res) => dashboardController.getGuests(req, res));
router.get('/finance', requirePermission('FINE_VIEW', 'SUBSCRIPTION_VIEW'), (req, res) => dashboardController.getFinance(req, res));
router.get('/procurement', requirePermission('VENDOR_VIEW', 'PURCHASE_ORDER_MANAGE'), (req, res) => dashboardController.getProcurement(req, res));
router.get('/alerts', (req, res) => dashboardController.getAlerts(req, res));
router.get('/activity', (req, res) => dashboardController.getActivity(req, res));
router.get('/popular-books', (req, res) => dashboardController.getPopularBooks(req, res));
// Dashboard insights are database-derived operational telemetry. They remain
// available to authorised dashboard users even when the premium AI provider is
// not enabled for a tenant.
router.get('/ai-insights', requirePermission('AI_INSIGHTS_VIEW'), (req, res) => dashboardController.getAiInsights(req, res));

module.exports = router;
