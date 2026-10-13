const express = require('express');
const { authenticate, requireTenant, requirePermission, requireFeature } = require('../../middleware/rbac');
const digitalController = require('./digital.controller');

/**
 * Digital Router
 * Single Responsibility: Defines digital library HTTP endpoints, RBAC permissions, device limits, and feature gate middleware.
 */
const router = express.Router();
router.use(authenticate, requireTenant);

// Dashboard & Analytics
router.get('/dashboard', requirePermission('DIGITAL_LIBRARY_VIEW'), (req, res) => digitalController.getDashboard(req, res));
router.get('/export/csv', requirePermission('DIGITAL_LIBRARY_VIEW'), (req, res) => digitalController.exportCsv(req, res));

// Licenses Allocation
router.get('/licenses', requirePermission('DIGITAL_LIBRARY_VIEW'), (req, res) => digitalController.listLicenses(req, res));
router.post('/licenses', requirePermission('DIGITAL_LICENSE_CREATE'), (req, res) => digitalController.createLicense(req, res));

// Digital Books Catalog
router.get('/books', requirePermission('DIGITAL_LIBRARY_VIEW'), (req, res) => digitalController.listBooks(req, res));
router.post('/books', requirePermission('DIGITAL_BOOK_CREATE'), requireFeature('DIGITAL_LIBRARY'), (req, res) => digitalController.createBook(req, res));
router.put('/books/:id', requirePermission('DIGITAL_BOOK_UPDATE', 'EBOOK_MANAGE', 'BOOK_UPDATE'), (req, res) => digitalController.updateBook(req, res));
router.delete('/books/:id', requirePermission('DIGITAL_BOOK_DELETE', 'EBOOK_MANAGE', 'BOOK_DELETE'), (req, res) => digitalController.deleteBook(req, res));
router.get('/books/:id/download', (req, res) => digitalController.downloadBook(req, res));
router.get('/books/:id/search', (req, res) => digitalController.searchBook(req, res));

// User Personalization: My Digital Library & Reading Progress
router.get('/my-library', (req, res) => digitalController.getMyLibrary(req, res));
router.get('/books/:id/progress', (req, res) => digitalController.getBookProgress(req, res));
router.post('/books/:id/progress', (req, res) => digitalController.saveProgress(req, res));

// Device Management
router.get('/devices', (req, res) => digitalController.listUserDevices(req, res));
router.delete('/devices/:deviceId', (req, res) => digitalController.revokeUserDevice(req, res));

// Bookmarks CRUD
router.get('/books/:id/bookmarks', (req, res) => digitalController.listBookmarks(req, res));
router.post('/books/:id/bookmarks', (req, res) => digitalController.createBookmark(req, res));
router.delete('/books/:id/bookmarks/:bookmarkId', (req, res) => digitalController.deleteBookmark(req, res));

// Notes CRUD
router.get('/books/:id/notes', (req, res) => digitalController.listNotes(req, res));
router.post('/books/:id/notes', (req, res) => digitalController.createNote(req, res));
router.delete('/books/:id/notes/:noteId', (req, res) => digitalController.deleteNote(req, res));

// Highlights CRUD
router.get('/books/:id/highlights', (req, res) => digitalController.listHighlights(req, res));
router.post('/books/:id/highlights', (req, res) => digitalController.createHighlight(req, res));
router.delete('/books/:id/highlights/:highlightId', (req, res) => digitalController.deleteHighlight(req, res));

// DRM Reader Session Lifecycle & AI Assistant
router.post('/reader/session', (req, res) => digitalController.createSession(req, res));
router.post('/reader/session/:id/heartbeat', (req, res) => digitalController.heartbeatSession(req, res));
router.post('/reader/session/:id/end', (req, res) => digitalController.endSession(req, res));
router.get('/reader/session/:id/content', (req, res) => digitalController.getSessionContent(req, res));
router.post('/reader/session/:id/ai-assist', (req, res) => digitalController.aiAssist(req, res));

// Active Session Management (Staff / Admin)
router.get('/reader/sessions/active', requirePermission('DIGITAL_LIBRARY_VIEW'), (req, res) => digitalController.listActiveSessions(req, res));
router.post('/reader/session/:id/revoke', requirePermission('DIGITAL_LICENSE_CREATE'), (req, res) => digitalController.revokeSession(req, res));

module.exports = router;
