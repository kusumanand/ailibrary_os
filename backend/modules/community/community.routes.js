const express = require('express');
const { authenticate, requireTenant, requirePermission } = require('../../middleware/rbac');
const communityController = require('./community.controller');

/**
 * Community Router
 * Single Responsibility: Defines community reviews and Ask-a-Librarian endpoints.
 */
const router = express.Router();
router.use(authenticate, requireTenant);

router.get('/reviews/:bookId', (req, res) => communityController.getReviews(req, res));
router.post('/reviews', (req, res) => communityController.createReview(req, res));

router.get('/ask-librarian', (req, res) => communityController.getInquiries(req, res));
router.post('/ask-librarian', (req, res) => communityController.createInquiry(req, res));
router.put('/ask-librarian/:id/respond', requirePermission('INQUIRY_MANAGE'), (req, res) => communityController.respondInquiry(req, res));

module.exports = router;
