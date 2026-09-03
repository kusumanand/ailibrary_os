const express = require('express');
const { authenticate, requireTenant, requirePermission } = require('../../middleware/rbac');
const searchController = require('./search.controller');

/**
 * Search Router
 * Single Responsibility: Defines search HTTP endpoints and middleware bindings.
 */
const router = express.Router();
router.use(authenticate, requireTenant);

router.get('/', requirePermission('SEARCH_ADVANCED', 'BOOK_SEARCH', 'PUBLIC_BOOK_SEARCH'), (req, res) => searchController.search(req, res));
router.get('/autocomplete', (req, res) => searchController.autocomplete(req, res));
router.get('/history', (req, res) => searchController.getHistory(req, res));
router.post('/saved', (req, res) => searchController.saveSearch(req, res));
router.get('/saved', (req, res) => searchController.getSavedSearches(req, res));
router.get('/related/:id', (req, res) => searchController.getRelated(req, res));

module.exports = router;
