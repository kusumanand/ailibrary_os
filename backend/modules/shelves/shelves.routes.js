const express = require('express');
const { authenticate, requireTenant, requirePermission } = require('../../middleware/rbac');
const shelvesController = require('./shelves.controller');

const router = express.Router();

router.use(authenticate, requireTenant);

// Location Hierarchy & List
router.get('/hierarchy', requirePermission('BRANCH_VIEW'), (req, res) => shelvesController.getHierarchy(req, res));
router.get('/', requirePermission('BRANCH_VIEW'), (req, res) => shelvesController.listShelves(req, res));

// Shelves CRUD & Copy Relocation
router.post('/', requirePermission('BRANCH_CREATE'), (req, res) => shelvesController.createShelf(req, res));
router.get('/:id', requirePermission('BRANCH_VIEW'), (req, res) => shelvesController.getShelfById(req, res));
router.put('/:id', requirePermission('BRANCH_UPDATE'), (req, res) => shelvesController.updateShelf(req, res));
router.delete('/:id', requirePermission('BRANCH_DELETE'), (req, res) => shelvesController.deactivateShelf(req, res));
router.post('/move-copy', requirePermission('BOOK_UPDATE'), (req, res) => shelvesController.moveCopy(req, res));

module.exports = router;
