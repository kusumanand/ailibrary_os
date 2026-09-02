const express = require('express');
const { authenticate, requireTenant, requirePermission, requireFeature } = require('../../middleware/rbac');
const branchesController = require('./branches.controller');

const router = express.Router();

router.use(authenticate, requireTenant);

// Metrics & Analytics
router.get('/dashboard', requirePermission('BRANCH_VIEW'), (req, res) => branchesController.getDashboard(req, res));
router.get('/export/csv', requirePermission('BRANCH_VIEW'), (req, res) => branchesController.exportCsv(req, res));

// Cross-Branch Transfers
router.get('/transfers', requirePermission('BRANCH_VIEW'), (req, res) => branchesController.listTransfers(req, res));
router.post('/transfers', requirePermission('BRANCH_UPDATE'), (req, res) => branchesController.requestTransfer(req, res));
router.post('/transfers/:id/status', requirePermission('BRANCH_UPDATE'), (req, res) => branchesController.updateTransferStatus(req, res));

// Branch CRUD & Bulk Operations
router.get('/', requirePermission('BRANCH_VIEW'), (req, res) => branchesController.listBranches(req, res));
router.post('/', requirePermission('BRANCH_CREATE'), requireFeature('MULTI_BRANCH'), (req, res) => branchesController.createBranch(req, res));
router.get('/:id', requirePermission('BRANCH_VIEW'), (req, res) => branchesController.getBranchById(req, res));
router.put('/:id', requirePermission('BRANCH_UPDATE'), (req, res) => branchesController.updateBranch(req, res));
router.delete('/:id', requirePermission('BRANCH_DELETE'), (req, res) => branchesController.deactivateBranch(req, res));
router.post('/:id/inventory-transfer', requirePermission('BRANCH_UPDATE'), (req, res) => branchesController.bulkInventoryTransfer(req, res));

module.exports = router;
