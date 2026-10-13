const branchesService = require('./branches.service');

/**
 * Branches Controller
 * Single Responsibility: HTTP request handling, parameter extraction, and status code delivery.
 */
class BranchesController {
  async getDashboard(req, res) {
    try {
      const stats = await branchesService.getDashboard(req.tenantId);
      res.json(stats);
    } catch (err) {
      console.error('Branch dashboard error:', err);
      res.status(500).json({ error: 'Internal server error fetching branch dashboard statistics' });
    }
  }

  async listTransfers(req, res) {
    try {
      const rawBranch = req.query.branchId || req.branchId || null;
      const branchId = (rawBranch && rawBranch !== 'all' && rawBranch !== 'undefined') ? rawBranch : null;
      const transfers = await branchesService.listTransfers(req.tenantId, branchId);
      res.json(transfers);
    } catch (err) {
      console.error('List transfers error:', err);
      res.status(500).json({ error: 'Internal server error listing book copy transfers' });
    }
  }

  async requestTransfer(req, res) {
    const { copyBarcode, copyId, toBranchId, reason } = req.body;

    try {
      const result = await branchesService.requestTransfer({
        tenantId: req.tenantId,
        userId: req.user.userId,
        copyBarcode,
        copyId,
        toBranchId,
        reason,
        ipAddress: req.ip
      });

      if (result.error === 'MISSING_REQUIRED_FIELDS') {
        return res.status(400).json({ error: 'toBranchId and copyBarcode or copyId are required' });
      }
      if (result.error === 'COPY_NOT_FOUND') {
        return res.status(404).json({ error: 'Book copy not found' });
      }
      if (result.error === 'COPY_NOT_TRANSFERRABLE') {
        return res.status(400).json({ error: result.message });
      }
      if (result.error === 'COPY_NOT_AVAILABLE') {
        return res.status(409).json({ error: result.message });
      }
      if (result.error === 'DUPLICATE_ACTIVE_TRANSFER') {
        return res.status(409).json({ error: result.message });
      }
      if (result.error === 'SAME_BRANCH') {
        return res.status(400).json({ error: 'Source and destination branches must be different' });
      }

      res.status(201).json(result.data);
    } catch (err) {
      console.error('Create transfer error:', err);
      res.status(500).json({ error: 'Internal server error requesting book copy transfer' });
    }
  }

  async updateTransferStatus(req, res) {
    const { status } = req.body;

    try {
      const result = await branchesService.updateTransferStatus({
        tenantId: req.tenantId,
        userId: req.user.userId,
        transferId: req.params.id,
        status,
        ipAddress: req.ip
      });

      if (result.error === 'INVALID_STATUS') {
        return res.status(400).json({ error: 'Status must be one of: approved, in_transit, received, cancelled, rejected' });
      }
      if (result.error === 'NOT_FOUND') {
        return res.status(404).json({ error: 'Transfer record not found' });
      }
      if (result.error === 'TRANSFER_ALREADY_FINALIZED') {
        return res.status(409).json({ error: result.message });
      }
      if (result.error === 'INVALID_STATE_TRANSITION') {
        return res.status(400).json({ error: result.message });
      }

      res.json(result.data);
    } catch (err) {
      console.error('Update transfer status error:', err);
      res.status(500).json({ error: 'Internal server error updating transfer status' });
    }
  }

  async exportCsv(req, res) {
    try {
      const csvContent = await branchesService.exportCsv(req.tenantId);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="branches_directory.csv"');
      res.send(csvContent);
    } catch (err) {
      console.error('Export branches error:', err);
      res.status(500).json({ error: 'Internal server error exporting branch directory' });
    }
  }

  async listBranches(req, res) {
    const search = (req.query.search || req.query.q || '').trim();
    const userRole = req.user?.role;
    const isBranchScopedStaff = ['librarian', 'assistant_librarian'].includes(userRole);
    const rawBranch = isBranchScopedStaff ? req.branchId : (req.query.branchId || null);
    const branchId = (rawBranch && rawBranch !== 'all' && rawBranch !== 'undefined') ? rawBranch : null;

    try {
      const branches = await branchesService.listBranches(req.tenantId, search, branchId);
      res.json(branches);
    } catch (err) {
      console.error('List branches error:', err);
      res.status(500).json({ error: 'Internal server error while listing branches' });
    }
  }

  async getBranchById(req, res) {
    try {
      const branch = await branchesService.getBranchById(req.tenantId, req.params.id);
      if (!branch) {
        return res.status(404).json({ error: 'Branch not found' });
      }
      res.json(branch);
    } catch (err) {
      console.error('Get branch error:', err);
      res.status(500).json({ error: 'Internal server error fetching branch details' });
    }
  }

  async createBranch(req, res) {
    try {
      const result = await branchesService.createBranch({
        tenantId: req.tenantId,
        userId: req.user.userId,
        data: req.body,
        ipAddress: req.ip
      });

      if (result.error === 'NAME_AND_CODE_REQUIRED') {
        return res.status(400).json({ error: 'name and code are required' });
      }
      if (result.error === 'INVALID_MANAGER') {
        return res.status(400).json({ error: result.message || 'Invalid manager selected' });
      }
      if (result.error === 'TENANT_NOT_FOUND') {
        return res.status(404).json({ error: 'Tenant not found' });
      }
      if (result.error === 'FEATURE_NOT_AVAILABLE') {
        return res.status(403).json({
          code: 'FEATURE_NOT_AVAILABLE',
          error: result.message || 'Multi-branch operations require a plan upgrade.',
          message: result.message || 'Multi-branch operations require a plan upgrade.',
          requiredPlan: result.requiredPlan || 'STANDARD'
        });
      }
      if (result.error === 'BRANCH_LIMIT_REACHED') {
        return res.status(403).json({
          error: `Branch limit reached for your current plan (${result.maxBranches} branches)`
        });
      }
      if (result.error === 'CODE_EXISTS') {
        return res.status(409).json({ error: 'A branch with this code already exists for this tenant' });
      }

      res.status(201).json(result.data);
    } catch (err) {
      console.error('Create branch error:', err);
      res.status(500).json({ error: 'Internal server error while creating branch' });
    }
  }

  async updateBranch(req, res) {
    try {
      const result = await branchesService.updateBranch({
        tenantId: req.tenantId,
        userId: req.user.userId,
        branchId: req.params.id,
        data: req.body,
        ipAddress: req.ip
      });

      if (result.error === 'NAME_AND_CODE_REQUIRED') {
        return res.status(400).json({ error: 'name and code are required' });
      }
      if (result.error === 'NOT_FOUND') {
        return res.status(404).json({ error: 'Branch not found' });
      }
      if (result.error === 'CODE_EXISTS') {
        return res.status(409).json({ error: 'A branch with this code already exists for this tenant' });
      }

      res.json(result.data);
    } catch (err) {
      console.error('Update branch error:', err);
      res.status(500).json({ error: 'Internal server error while updating branch' });
    }
  }

  async deactivateBranch(req, res) {
    try {
      const result = await branchesService.deactivateBranch({
        tenantId: req.tenantId,
        userId: req.user.userId,
        branchId: req.params.id,
        ipAddress: req.ip
      });

      if (result.error === 'STAFF_ASSIGNED') {
        return res.status(409).json({
          error: 'Cannot deactivate a branch with staff still assigned to it. Reassign staff first.'
        });
      }
      if (result.error === 'COPIES_ASSIGNED') {
        return res.status(409).json({
          error: 'Cannot deactivate a branch with book copies still assigned to it. Transfer inventory first.'
        });
      }
      if (result.error === 'NOT_FOUND') {
        return res.status(404).json({ error: 'Branch not found' });
      }

      res.json(result.data);
    } catch (err) {
      console.error('Deactivate branch error:', err);
      res.status(500).json({ error: 'Internal server error while deactivating branch' });
    }
  }

  async bulkInventoryTransfer(req, res) {
    const fromBranchId = req.params.id;
    const { targetBranchId, copyIds, reason } = req.body;

    try {
      const result = await branchesService.bulkInventoryTransfer({
        tenantId: req.tenantId,
        userId: req.user.userId,
        fromBranchId,
        targetBranchId,
        copyIds,
        reason,
        ipAddress: req.ip
      });

      if (result.error === 'INVALID_INPUT') {
        return res.status(400).json({ error: 'targetBranchId and a non-empty copyIds array are required' });
      }
      if (result.error === 'BRANCHES_NOT_ACTIVE') {
        return res.status(400).json({
          error: 'Both source and target branches must be active and belong to your organization'
        });
      }
      if (result.error === 'NO_MATCHING_COPIES') {
        return res.status(404).json({ error: 'No matching book copies found in source branch to transfer' });
      }

      res.json(result.data);
    } catch (err) {
      console.error('Inventory transfer error:', err);
      res.status(500).json({ error: 'Internal server error transferring inventory' });
    }
  }
}

module.exports = new BranchesController();
