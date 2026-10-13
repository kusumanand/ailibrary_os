const express = require('express');
const { authenticate, requireTenant, requirePermission, requireFeature } = require('../../middleware/rbac');
const circulationController = require('./circulation.controller');

const router = express.Router();
router.use(authenticate, requireTenant);

// Member Self Services
router.get('/my-borrowed', requirePermission('MY_BORROWED_BOOKS'), (req, res) => circulationController.getMyBorrowed(req, res));
router.get('/my-history', requirePermission('MY_BORROWING_HISTORY'), (req, res) => circulationController.getMyHistory(req, res));
router.get('/my-fines', requirePermission('MY_FINE_VIEW'), (req, res) => circulationController.getMyFines(req, res));

// Staff Circulation Views
router.get('/', requirePermission('CIRCULATION_VIEW'), (req, res) => circulationController.listCirculation(req, res));
router.get('/overdue', requirePermission('CIRCULATION_VIEW'), (req, res) => circulationController.getOverdue(req, res));
router.get('/member/:memberId', requirePermission('CIRCULATION_VIEW'), (req, res) => circulationController.getMemberCirculation(req, res));
router.get('/:id/return-details', requirePermission('BOOK_RETURN'), requireFeature('CIRCULATION'), (req, res) => circulationController.getReturnDetails(req, res));
router.get('/:id/payments', requirePermission('FINE_VIEW'), requireFeature('FINE_MANAGEMENT'), (req, res) => circulationController.getFinePayments(req, res));

// Transactions & Lifecycle
router.post('/issue', requirePermission('BOOK_ISSUE'), requireFeature('CIRCULATION'), (req, res) => circulationController.issueBook(req, res));
router.post('/:id/return-transaction', requirePermission('BOOK_RETURN'), requireFeature('CIRCULATION'), (req, res) => circulationController.processReturnTransaction(req, res));
router.post('/:id/return', requirePermission('BOOK_RETURN'), requireFeature('CIRCULATION'), (req, res) => circulationController.returnBook(req, res));
router.post('/:id/damage', requirePermission('BOOK_RETURN'), requireFeature('CIRCULATION'), (req, res) => circulationController.markAsDamaged(req, res));
router.post('/:id/lost', requirePermission('BOOK_RETURN'), requireFeature('CIRCULATION'), (req, res) => circulationController.markAsLost(req, res));
router.post('/:id/renew', requirePermission('BOOK_RENEW'), requireFeature('CIRCULATION'), (req, res) => circulationController.renewBook(req, res));
router.post('/:id/assess-fine', requirePermission('FINE_COLLECT'), requireFeature('FINE_MANAGEMENT'), (req, res) => circulationController.assessFine(req, res));
router.post('/:id/pay-fine', requirePermission('FINE_COLLECT'), requireFeature('FINE_MANAGEMENT'), (req, res) => circulationController.payFine(req, res));
router.post('/:id/waive-fine', requirePermission('FINE_COLLECT'), requireFeature('FINE_MANAGEMENT'), (req, res) => circulationController.waiveFine(req, res));

module.exports = router;
