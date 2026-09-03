const express = require('express');
const { authenticate, requireTenant, requirePermission } = require('../../middleware/rbac');
const bookCopiesController = require('./book-copies.controller');

/**
 * Book Copies Router
 * Single Responsibility: Defines HTTP routes for book copies and barcodes with RBAC permissions.
 */
const router = express.Router();
router.use(authenticate, requireTenant);

router.get('/', requirePermission('BOOK_VIEW'), (req, res) => bookCopiesController.listCopies(req, res));
router.get('/:id', requirePermission('BOOK_VIEW'), (req, res) => bookCopiesController.getCopy(req, res));
router.post('/', requirePermission('BOOK_CREATE'), (req, res) => bookCopiesController.createCopy(req, res));
router.put('/:id', requirePermission('BOOK_UPDATE'), (req, res) => bookCopiesController.updateCopy(req, res));
router.patch('/:id/status', requirePermission('BOOK_UPDATE', 'BOOK_COPY_UPDATE', 'INVENTORY_UPDATE'), (req, res) => bookCopiesController.updateStatus(req, res));
router.patch('/:id/condition', requirePermission('BOOK_UPDATE', 'BOOK_COPY_UPDATE', 'INVENTORY_UPDATE'), (req, res) => bookCopiesController.updateCondition(req, res));
router.delete('/:id', requirePermission('BOOK_DELETE'), (req, res) => bookCopiesController.deleteCopy(req, res));

// Barcode generation & print routes
router.post('/generate', requirePermission('BOOK_BARCODE_SCAN'), (req, res) => bookCopiesController.generateBarcodes(req, res));
router.post(['/print', '/print-data'], requirePermission('BOOK_BARCODE_SCAN'), (req, res) => bookCopiesController.printBarcodes(req, res));

module.exports = router;
