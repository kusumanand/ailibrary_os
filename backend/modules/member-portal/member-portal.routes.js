const express = require('express');
const { authenticate, requireTenant } = require('../../middleware/rbac');
const memberPortalController = require('./member-portal.controller');

/**
 * Member Portal Router
 * Single Responsibility: Defines member self-service HTTP endpoints and middleware bindings.
 */
const router = express.Router();
router.use(authenticate, requireTenant);

router.get('/dashboard', (req, res) => memberPortalController.getDashboard(req, res));
router.get('/loans', (req, res) => memberPortalController.getLoans(req, res));
router.post('/loans/:id/renew', (req, res) => memberPortalController.renewLoan(req, res));

router.get('/wishlist', (req, res) => memberPortalController.getWishlist(req, res));
router.post('/wishlist/:bookId', (req, res) => memberPortalController.addToWishlist(req, res));
router.delete('/wishlist/:bookId', (req, res) => memberPortalController.removeFromWishlist(req, res));

router.get('/fines', (req, res) => memberPortalController.getFines(req, res));
router.post('/fines/:circulationId/pay', (req, res) => memberPortalController.payFine(req, res));

router.get('/reading-history', (req, res) => memberPortalController.getReadingHistory(req, res));

router.get('/support-tickets', (req, res) => memberPortalController.getSupportTickets(req, res));
router.post('/support-tickets', (req, res) => memberPortalController.createSupportTicket(req, res));
router.get('/support-tickets/:id', (req, res) => memberPortalController.getTicketDetail(req, res));
router.post('/support-tickets/:id/reply', (req, res) => memberPortalController.replyToTicket(req, res));

router.post('/security/change-password', (req, res) => memberPortalController.changePassword(req, res));

router.get('/reviews/:bookId', (req, res) => memberPortalController.getReviews(req, res));
router.post('/reviews/:bookId', (req, res) => memberPortalController.submitReview(req, res));

router.get('/recommendations', (req, res) => memberPortalController.getRecommendations(req, res));
router.get('/preferences', (req, res) => memberPortalController.getPreferences(req, res));
router.patch('/preferences', (req, res) => memberPortalController.updatePreferences(req, res));

module.exports = router;

