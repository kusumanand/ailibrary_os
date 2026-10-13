const express = require('express');
const { authenticate, requireTenant, requirePermission } = require('../../middleware/rbac');
const shelvesController = require('./shelves.controller');

const router = express.Router();

router.use(authenticate, requireTenant);

// Location Hierarchy & List
router.get('/hierarchy', requirePermission('SHELF_VIEW', 'BRANCH_VIEW'), (req, res) => shelvesController.getHierarchy(req, res));
router.get('/', requirePermission('SHELF_VIEW', 'BRANCH_VIEW'), (req, res) => shelvesController.listShelves(req, res));

// Shelves CRUD & Copy Relocation
router.post('/', requirePermission('SHELF_CREATE', 'BRANCH_CREATE'), (req, res) => shelvesController.createShelf(req, res));
router.get('/:id', requirePermission('SHELF_VIEW', 'BRANCH_VIEW'), (req, res) => shelvesController.getShelfById(req, res));
router.put('/:id', requirePermission('SHELF_UPDATE', 'BRANCH_UPDATE'), (req, res) => shelvesController.updateShelf(req, res));
router.delete('/:id', requirePermission('SHELF_DELETE', 'BRANCH_DELETE'), (req, res) => shelvesController.deactivateShelf(req, res));
router.post('/move-copy', requirePermission('SHELF_UPDATE', 'BOOK_UPDATE'), (req, res) => shelvesController.moveCopy(req, res));

module.exports = router;
