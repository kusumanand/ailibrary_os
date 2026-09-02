const express = require('express');
const { authenticate, requireTenant, requirePermission, requireFeature } = require('../../middleware/rbac');
const booksController = require('./books.controller');

const router = express.Router();
router.use(authenticate, requireTenant);

// Catalog Data & Analytics
router.get('/export/csv', requirePermission('BOOK_VIEW'), (req, res) => booksController.exportCsv(req, res));
router.get('/dashboard', requirePermission('BOOK_VIEW'), (req, res) => booksController.getDashboard(req, res));

// Barcode & Physical Copies
router.get('/copies/lookup/:barcode', requirePermission('BOOK_VIEW'), (req, res) => booksController.lookupCopy(req, res));
router.put('/copies/:copyId', requirePermission('BOOK_UPDATE'), (req, res) => booksController.updateCopy(req, res));
router.put('/copies/:copyId/replace-barcode', requirePermission('BOOK_UPDATE'), (req, res) => booksController.replaceBarcode(req, res));
router.post('/barcodes/print-data', requirePermission('BOOK_BARCODE_SCAN'), (req, res) => booksController.printBarcodes(req, res));

// Bulk Import
router.post('/bulk-import', requirePermission('BOOK_BULK_IMPORT'), requireFeature('CORE_BOOK_MANAGEMENT'), (req, res) => booksController.bulkImport(req, res));

// Main Books CRUD
router.get('/', requirePermission('BOOK_VIEW'), (req, res) => booksController.getBooks(req, res));
router.post('/', requirePermission('BOOK_CREATE'), requireFeature('CORE_BOOK_MANAGEMENT'), (req, res) => booksController.createBook(req, res));
router.get('/:id', requirePermission('BOOK_VIEW'), (req, res) => booksController.getBookById(req, res));
router.put('/:id', requirePermission('BOOK_UPDATE'), requireFeature('CORE_BOOK_MANAGEMENT'), (req, res) => booksController.updateBook(req, res));
router.delete('/:id', requirePermission('BOOK_DELETE'), (req, res) => booksController.deleteBook(req, res));
router.post('/:id/copies', requirePermission('BOOK_UPDATE'), requireFeature('CORE_BOOK_MANAGEMENT'), (req, res) => booksController.addCopies(req, res));

module.exports = router;
