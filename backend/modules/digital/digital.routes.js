const express = require('express');
const { authenticate, requireTenant, requirePermission, requireFeature } = require('../../middleware/rbac');
const digitalController = require('./digital.controller');

/**
 * Digital Router
 * Single Responsibility: Defines digital library HTTP endpoints and permissions.
 */
const router = express.Router();
router.use(authenticate, requireTenant);

router.get('/dashboard', requirePermission('DIGITAL_LIBRARY_VIEW'), (req, res) => digitalController.getDashboard(req, res));
router.get('/licenses', requirePermission('DIGITAL_LIBRARY_VIEW'), (req, res) => digitalController.listLicenses(req, res));
router.post('/licenses', requirePermission('DIGITAL_LICENSE_CREATE'), (req, res) => digitalController.createLicense(req, res));
router.get('/books', requirePermission('DIGITAL_LIBRARY_VIEW'), (req, res) => digitalController.listBooks(req, res));
router.post('/books', requirePermission('DIGITAL_BOOK_CREATE'), requireFeature('DIGITAL_LIBRARY'), (req, res) => digitalController.createBook(req, res));

router.post('/reader/session', (req, res) => digitalController.createSession(req, res));
router.post('/reader/session/:id/heartbeat', (req, res) => digitalController.heartbeatSession(req, res));
router.post('/reader/session/:id/end', (req, res) => digitalController.endSession(req, res));
router.get('/reader/session/:id/content', (req, res) => digitalController.getSessionContent(req, res));

router.get('/export/csv', requirePermission('DIGITAL_LIBRARY_VIEW'), (req, res) => digitalController.exportCsv(req, res));

module.exports = router;
