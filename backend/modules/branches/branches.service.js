const pool = require('../../db/pool');
const branchesRepository = require('./branches.repository');
const { logAction } = require('../../utils/audit');
const { PLAN_FEATURE_FLAGS } = require('../../config/featureFlags');

/**
 * Branches Service
 * Single Responsibility: Business logic, transactional orchestration, validations, CSV formatting, and audit logs.
 */
class BranchesService {
  async getDashboard(tenantId) {
    return branchesRepository.getDashboardMetrics(tenantId);
  }

  async listTransfers(tenantId, branchId = null) {
    return branchesRepository.listTransfers(tenantId, branchId);
  }

  async requestTransfer({ tenantId, userId, copyBarcode, copyId, toBranchId, reason, ipAddress }) {
    if (!toBranchId || (!copyBarcode && !copyId)) {
      return { error: 'MISSING_REQUIRED_FIELDS' };
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const copy = await branchesRepository.findCopyForTransfer(tenantId, copyBarcode || copyId, client);
      if (!copy) {
        await client.query('ROLLBACK');
        return { error: 'COPY_NOT_FOUND' };
      }

      if (['lost', 'damaged', 'withdrawn'].includes(copy.condition) || ['lost', 'damaged', 'withdrawn'].includes(copy.status)) {
        await client.query('ROLLBACK');
        return {
          error: 'COPY_NOT_TRANSFERRABLE',
          message: `Book copy "${copy.bookTitle}" is marked as ${copy.condition || copy.status} and cannot be transferred.`
        };
      }

      if (copy.status !== 'available') {
        await client.query('ROLLBACK');
        return {
          error: 'COPY_NOT_AVAILABLE',
          message: `Book copy "${copy.bookTitle}" is currently ${copy.status} and cannot be transferred.`
        };
      }

      const hasActiveTransfer = await branchesRepository.checkActiveTransferForCopy(tenantId, copy.id, client);
      if (hasActiveTransfer) {
        await client.query('ROLLBACK');
        return {
          error: 'DUPLICATE_ACTIVE_TRANSFER',
          message: `An active transfer request already exists for book copy "${copy.bookTitle}".`
        };
      }

      if (copy.branch_id === toBranchId) {
        await client.query('ROLLBACK');
        return { error: 'SAME_BRANCH' };
      }

      const transfer = await branchesRepository.createTransferRecord(
        tenantId,
        copy.branch_id,
        toBranchId,
        copy.id,
        userId,
        reason,
        client
      );

      await branchesRepository.markCopyReserved(copy.id, client);

      await client.query('COMMIT');

      await logAction({
        tenantId,
        userId,
        action: 'BOOK_TRANSFER_REQUEST',
        resourceType: 'book_transfers',
        resourceId: transfer.id,
        details: { copyId: copy.id, toBranchId },
        ipAddress
      });

      return { data: transfer };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async updateTransferStatus({ tenantId, userId, transferId, status, ipAddress }) {
    if (!['approved', 'in_transit', 'received', 'cancelled', 'rejected'].includes(status)) {
      return { error: 'INVALID_STATUS' };
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const transfer = await branchesRepository.findTransferForUpdate(tenantId, transferId, client);
      if (!transfer) {
        await client.query('ROLLBACK');
        return { error: 'NOT_FOUND' };
      }

      if (['received', 'cancelled', 'rejected'].includes(transfer.status)) {
        await client.query('ROLLBACK');
        return {
          error: 'TRANSFER_ALREADY_FINALIZED',
          message: `Transfer is already finalized with status: ${transfer.status}`
        };
      }

      if (status === 'received' && !['in_transit', 'approved', 'requested'].includes(transfer.status)) {
        await client.query('ROLLBACK');
        return {
          error: 'INVALID_STATE_TRANSITION',
          message: 'Transfer must be requested, approved, or in_transit before it can be marked received.'
        };
      }

      let updatedRecord;
      if (status === 'received') {
        updatedRecord = await branchesRepository.updateTransferStatus(tenantId, transferId, status, userId, client);
        await branchesRepository.relocateCopy(tenantId, transfer.copy_id, transfer.to_branch_id, client);
      } else if (status === 'in_transit') {
        updatedRecord = await branchesRepository.updateTransferStatus(tenantId, transferId, status, null, client);
        await branchesRepository.setCopyInTransit(tenantId, transfer.copy_id, client);
      } else if (status === 'cancelled' || status === 'rejected') {
        updatedRecord = await branchesRepository.updateTransferStatus(tenantId, transferId, status, null, client);
        await branchesRepository.makeCopyAvailable(tenantId, transfer.copy_id, client);
      } else {
        updatedRecord = await branchesRepository.updateTransferStatus(tenantId, transferId, status, null, client);
      }

      await client.query('COMMIT');

      await logAction({
        tenantId,
        userId,
        action: 'BOOK_TRANSFER_STATUS_CHANGE',
        resourceType: 'book_transfers',
        resourceId: transferId,
        details: { status },
        ipAddress
      });

      return { data: updatedRecord };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async exportCsv(tenantId) {
    const rows = await branchesRepository.getBranchExportRows(tenantId);
    let csvContent = 'ID,Branch Name,Branch Code,Type,City,State,Phone,Manager,Status,Created Date\n';
    rows.forEach((r) => {
      const createdStr = r.created_at ? r.created_at.toISOString().split('T')[0] : '';
      csvContent += `"${r.id}","${r.name}","${r.code}","${r.branch_type || 'academic'}","${r.city || ''}","${r.state || ''}","${r.contact_phone || ''}","${r.manager_name || 'Unassigned'}","${r.is_active ? 'Active' : 'Inactive'}","${createdStr}"\n`;
    });
    return csvContent;
  }

  async ensureMainBranch(tenantId, userId = null) {
    return branchesRepository.ensureMainBranchForTenant(tenantId, userId);
  }

  async listBranches(tenantId, search, branchId = null) {
    let branches = await branchesRepository.listBranches(tenantId, search, branchId);
    if ((!branches || branches.length === 0) && !search && (!branchId || branchId === 'all')) {
      await branchesRepository.ensureMainBranchForTenant(tenantId);
      branches = await branchesRepository.listBranches(tenantId, search, branchId);
    }
    return branches;
  }

  async getBranchById(tenantId, branchId) {
    const branch = await branchesRepository.getBranchDetail(tenantId, branchId);
    if (!branch) return null;

    const [staff, shelves] = await Promise.all([
      branchesRepository.getBranchStaff(tenantId, branchId),
      branchesRepository.getBranchShelves(tenantId, branchId)
    ]);

    return {
      ...branch,
      staff,
      shelves
    };
  }

  async createBranch({ tenantId, userId, data, ipAddress }) {
    const { name, code } = data || {};
    if (!name || !code || !name.trim() || !code.trim()) {
      return { error: 'NAME_AND_CODE_REQUIRED' };
    }

    const currentCount = await branchesRepository.countActiveBranches(tenantId);

    // Multi-branch gating: creating additional branches beyond 1 requires MULTI_BRANCH feature
    if (currentCount >= 1) {
      const tier = await branchesRepository.getTenantTier(tenantId);
      const enabledFeatures = PLAN_FEATURE_FLAGS[tier] || PLAN_FEATURE_FLAGS.basic;
      if (!enabledFeatures.has('MULTI_BRANCH')) {
        return {
          error: 'FEATURE_NOT_AVAILABLE',
          requiredPlan: 'STANDARD',
          message: 'Multi-branch operations require a Standard or Premium subscription plan.'
        };
      }
    }

    const maxBranches = await branchesRepository.getTenantMaxBranches(tenantId);
    if (maxBranches === null) {
      return { error: 'TENANT_NOT_FOUND' };
    }

    if (currentCount >= maxBranches) {
      return {
        error: 'BRANCH_LIMIT_REACHED',
        maxBranches
      };
    }

    const isUuid = (val) => val && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(val);
    if (data.managerId && isUuid(data.managerId)) {
      const staffRes = await pool.query('SELECT id FROM users WHERE id = $1 AND tenant_id = $2', [data.managerId, tenantId]);
      if (staffRes.rows.length === 0) {
        return { error: 'INVALID_MANAGER', message: 'Assigned manager does not exist in this library' };
      }
    }

    try {
      const created = await branchesRepository.insertBranch(tenantId, data);

      await logAction({
        tenantId,
        userId,
        action: 'BRANCH_CREATE',
        resourceType: 'branches',
        resourceId: created.id,
        details: { name: created.name, code: created.code },
        ipAddress
      });

      return { data: created };
    } catch (err) {
      if (err.code === '23505') {
        return { error: 'CODE_EXISTS' };
      }
      throw err;
    }
  }

  async updateBranch({ tenantId, userId, branchId, data, ipAddress }) {
    const { name, code } = data;
    if (!name || !code) {
      return { error: 'NAME_AND_CODE_REQUIRED' };
    }

    try {
      const updated = await branchesRepository.updateBranch(tenantId, branchId, data);
      if (!updated) {
        return { error: 'NOT_FOUND' };
      }

      await logAction({
        tenantId,
        userId,
        action: 'BRANCH_UPDATE',
        resourceType: 'branches',
        resourceId: branchId,
        details: { name, code },
        ipAddress
      });

      return { data: updated };
    } catch (err) {
      if (err.code === '23505') {
        return { error: 'CODE_EXISTS' };
      }
      throw err;
    }
  }

  async deactivateBranch({ tenantId, userId, branchId, ipAddress }) {
    const staffCount = await branchesRepository.countAssignedStaff(tenantId, branchId);
    if (staffCount > 0) {
      return { error: 'STAFF_ASSIGNED' };
    }

    const copiesCount = await branchesRepository.countAssignedCopies(tenantId, branchId);
    if (copiesCount > 0) {
      return { error: 'COPIES_ASSIGNED' };
    }

    const result = await branchesRepository.deactivateBranch(tenantId, branchId);
    if (!result) {
      return { error: 'NOT_FOUND' };
    }

    await logAction({
      tenantId,
      userId,
      action: 'BRANCH_DEACTIVATE',
      resourceType: 'branches',
      resourceId: branchId,
      details: {},
      ipAddress
    });

    return { data: { id: branchId, deactivated: true } };
  }

  async bulkInventoryTransfer({ tenantId, userId, fromBranchId, targetBranchId, copyIds, reason, ipAddress }) {
    if (!targetBranchId || !copyIds || !Array.isArray(copyIds) || copyIds.length === 0) {
      return { error: 'INVALID_INPUT' };
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const areActive = await branchesRepository.verifyBranchesActive(tenantId, [fromBranchId, targetBranchId], client);
      if (!areActive) {
        await client.query('ROLLBACK');
        return { error: 'BRANCHES_NOT_ACTIVE' };
      }

      const transferredCopies = await branchesRepository.bulkRelocateCopies(
        tenantId,
        fromBranchId,
        targetBranchId,
        copyIds,
        client
      );

      const transferredCount = transferredCopies.length;
      if (transferredCount === 0) {
        await client.query('ROLLBACK');
        return { error: 'NO_MATCHING_COPIES' };
      }

      await branchesRepository.bulkRecordCompletedTransfers(
        tenantId,
        fromBranchId,
        targetBranchId,
        transferredCopies,
        userId,
        reason,
        client
      );

      await client.query('COMMIT');

      await logAction({
        tenantId,
        userId,
        action: 'BRANCH_INVENTORY_TRANSFER',
        resourceType: 'branches',
        resourceId: fromBranchId,
        details: { targetBranchId, transferredCount, copyIds },
        ipAddress
      });

      return {
        data: {
          success: true,
          fromBranchId,
          targetBranchId,
          transferredCount,
          transferredCopies
        }
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}

module.exports = new BranchesService();
