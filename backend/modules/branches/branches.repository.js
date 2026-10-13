const pool = require('../../db/pool');

/**
 * Branches Repository
 * Single Responsibility: Pure SQL execution and relational mapping for branches and transfers.
 */
class BranchesRepository {
  async getDashboardMetrics(tenantId) {
    const statsRes = await pool.query(
      `SELECT
         COUNT(*) AS "totalBranches",
         COUNT(*) FILTER (WHERE is_active = true) AS "activeBranches",
         (SELECT COUNT(*) FROM book_copies bc WHERE bc.tenant_id = $1) AS "totalCopies",
         (SELECT COUNT(*) FROM circulation_records cr WHERE cr.tenant_id = $1 AND cr.status IN ('issued', 'overdue')) AS "activeLoans",
         (SELECT COUNT(*) FROM users u WHERE u.tenant_id = $1 AND u.role = 'member') AS "totalMembers",
         (SELECT COUNT(*) FROM book_transfers bt WHERE bt.tenant_id = $1 AND bt.status IN ('requested', 'in_transit')) AS "pendingTransfers"
       FROM branches
       WHERE tenant_id = $1`,
      [tenantId]
    );

    const row = statsRes.rows[0] || {};
    return {
      totalBranches: parseInt(row.totalBranches, 10) || 0,
      activeBranches: parseInt(row.activeBranches, 10) || 0,
      totalCopies: parseInt(row.totalCopies, 10) || 0,
      activeLoans: parseInt(row.activeLoans, 10) || 0,
      totalMembers: parseInt(row.totalMembers, 10) || 0,
      pendingTransfers: parseInt(row.pendingTransfers, 10) || 0
    };
  }

  async listTransfers(tenantId, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const params = [tenantId];
    let branchFilter = '';
    if (isUuid) {
      params.push(branchId);
      branchFilter = ` AND (bt.from_branch_id = $2 OR bt.to_branch_id = $2)`;
    }

    const result = await pool.query(
      `SELECT bt.id, bt.status, bt.reason, bt.requested_at AS "requestedAt", bt.transferred_at AS "transferredAt",
              bFrom.name AS "fromBranchName", bFrom.code AS "fromBranchCode",
              bTo.name AS "toBranchName", bTo.code AS "toBranchCode",
              bc.barcode, b.title AS "bookTitle", b.author AS "bookAuthor",
              uReq.full_name AS "requestedByName"
       FROM book_transfers bt
       JOIN branches bFrom ON bFrom.id = bt.from_branch_id
       JOIN branches bTo ON bTo.id = bt.to_branch_id
       JOIN book_copies bc ON bc.id = bt.copy_id
       JOIN books b ON b.id = bc.book_id
       LEFT JOIN users uReq ON uReq.id = bt.requested_by
       WHERE bt.tenant_id = $1 ${branchFilter}
       ORDER BY bt.requested_at DESC`,
      params
    );
    return result.rows;
  }

  async findCopyForTransfer(tenantId, identifier, client = pool) {
    const result = await client.query(
      `SELECT bc.id, bc.branch_id, bc.status, bc.condition, b.title AS "bookTitle"
       FROM book_copies bc
       JOIN books b ON b.id = bc.book_id
       WHERE bc.tenant_id = $1 AND (bc.barcode = $2 OR bc.id::text = $2)`,
      [tenantId, identifier]
    );
    return result.rows[0] || null;
  }

  async checkActiveTransferForCopy(tenantId, copyId, client = pool) {
    const result = await client.query(
      `SELECT id FROM book_transfers WHERE tenant_id = $1 AND copy_id = $2 AND status IN ('requested', 'approved', 'in_transit') LIMIT 1`,
      [tenantId, copyId]
    );
    return result.rows.length > 0;
  }

  async createTransferRecord(tenantId, fromBranchId, toBranchId, copyId, requestedBy, reason, client = pool) {
    const result = await client.query(
      `INSERT INTO book_transfers (tenant_id, from_branch_id, to_branch_id, copy_id, status, requested_by, reason)
       VALUES ($1, $2, $3, $4, 'requested', $5, $6)
       RETURNING id, status, requested_at AS "requestedAt"`,
      [tenantId, fromBranchId, toBranchId, copyId, requestedBy, reason || 'Branch Inventory Balance']
    );
    return result.rows[0];
  }

  async markCopyReserved(copyId, client = pool) {
    await client.query(`UPDATE book_copies SET status = 'reserved' WHERE id = $1`, [copyId]);
  }

  async setCopyInTransit(tenantId, copyId, client = pool) {
    await client.query(`UPDATE book_copies SET status = 'in_transit', shelf_id = NULL, rack_location_id = NULL WHERE id = $1 AND tenant_id = $2`, [copyId, tenantId]);
  }

  async findTransferForUpdate(tenantId, transferId, client = pool) {
    const result = await client.query(
      `SELECT bt.id, bt.copy_id, bt.from_branch_id, bt.to_branch_id, bt.status
       FROM book_transfers bt
       WHERE bt.id = $1 AND bt.tenant_id = $2 FOR UPDATE`,
      [transferId, tenantId]
    );
    return result.rows[0] || null;
  }

  async updateTransferStatus(tenantId, transferId, status, approvedBy = null, client = pool) {
    if (status === 'received') {
      const result = await client.query(
        `UPDATE book_transfers
         SET status = $1, approved_by = COALESCE($2, approved_by), transferred_at = CURRENT_TIMESTAMP
         WHERE id = $3 AND tenant_id = $4
         RETURNING id, status`,
        [status, approvedBy, transferId, tenantId]
      );
      return result.rows[0];
    }

    const result = await client.query(
      `UPDATE book_transfers SET status = $1 WHERE id = $2 AND tenant_id = $3 RETURNING id, status`,
      [status, transferId, tenantId]
    );
    return result.rows[0];
  }

  async relocateCopy(tenantId, copyId, targetBranchId, client = pool) {
    await client.query(
      `UPDATE book_copies SET branch_id = $1, status = 'available', shelf_id = NULL, rack_location_id = NULL WHERE id = $2 AND tenant_id = $3`,
      [targetBranchId, copyId, tenantId]
    );
  }

  async makeCopyAvailable(tenantId, copyId, client = pool) {
    await client.query(`UPDATE book_copies SET status = 'available' WHERE id = $1 AND tenant_id = $2`, [copyId, tenantId]);
  }

  async getBranchExportRows(tenantId) {
    const result = await pool.query(
      `SELECT br.id, br.name, br.code, br.address, br.contact_phone, br.city, br.state, br.branch_type, br.is_active, br.created_at,
              u.full_name AS manager_name
       FROM branches br
       LEFT JOIN users u ON u.id = br.manager_id
       WHERE br.tenant_id = $1
       ORDER BY br.created_at ASC`,
      [tenantId]
    );
    return result.rows;
  }

  async listBranches(tenantId, search = '', branchId = null) {
    let whereClause = `WHERE br.tenant_id = $1 AND br.is_active = true`;
    const queryParams = [tenantId];

    if (search) {
      queryParams.push(`%${search}%`);
      whereClause += ` AND (br.name ILIKE $${queryParams.length} OR br.code ILIKE $${queryParams.length} OR br.city ILIKE $${queryParams.length} OR br.address ILIKE $${queryParams.length})`;
    }

    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    if (isUuid && branchId !== 'all') {
      queryParams.push(branchId);
      whereClause += ` AND br.id = $${queryParams.length}`;
    }

    const result = await pool.query(
      `SELECT br.id, br.name, br.code, br.address, br.contact_phone AS "contactPhone",
              br.city, br.state, br.pincode, br.branch_type AS "branchType", br.operating_hours AS "operatingHours",
              br.manager_id AS "managerId", br.is_active AS "isActive", br.created_at AS "createdAt",
              mgr.full_name AS "managerName", mgr.email AS "managerEmail",
              (SELECT COUNT(*) FROM book_copies bc WHERE bc.branch_id = br.id AND bc.tenant_id = $1) AS "totalCopies",
              (SELECT COUNT(*) FROM book_copies bc WHERE bc.branch_id = br.id AND bc.tenant_id = $1 AND bc.status = 'available') AS "availableCopies",
              (SELECT COUNT(*) FROM circulation_records cr WHERE cr.branch_id = br.id AND cr.tenant_id = $1 AND cr.status IN ('issued', 'overdue')) AS "activeLoans",
              (SELECT COUNT(*) FROM users u WHERE u.branch_id = br.id AND u.tenant_id = $1 AND u.role = 'member') AS "memberCount",
              (SELECT COUNT(*) FROM users u WHERE u.branch_id = br.id AND u.tenant_id = $1 AND u.role IN ('tenant_admin', 'librarian', 'assistant_librarian')) AS "staffCount"
       FROM branches br
       LEFT JOIN users mgr ON mgr.id = br.manager_id
       ${whereClause}
       ORDER BY br.created_at ASC`,
      queryParams
    );
    return result.rows;
  }

  async getBranchDetail(tenantId, branchId) {
    const result = await pool.query(
      `SELECT br.id, br.name, br.code, br.address, br.contact_phone AS "contactPhone",
              br.city, br.state, br.pincode, br.branch_type AS "branchType", br.operating_hours AS "operatingHours",
              br.holiday_calendar AS "holidayCalendar", br.manager_id AS "managerId", br.is_active AS "isActive",
              br.created_at AS "createdAt", mgr.full_name AS "managerName", mgr.email AS "managerEmail"
       FROM branches br
       LEFT JOIN users mgr ON mgr.id = br.manager_id
       WHERE br.id = $1 AND br.tenant_id = $2`,
      [branchId, tenantId]
    );
    return result.rows[0] || null;
  }

  async getBranchStaff(tenantId, branchId) {
    const result = await pool.query(
      `SELECT u.id, u.full_name AS "name", u.email, u.role
       FROM users u
       WHERE u.branch_id = $1 AND u.tenant_id = $2 AND u.role IN ('tenant_admin', 'librarian', 'assistant_librarian') AND u.is_active = true`,
      [branchId, tenantId]
    );
    return result.rows;
  }

  async getBranchShelves(tenantId, branchId) {
    const result = await pool.query(
      `SELECT s.id, s.name, s.code, s.floor, s.section, s.capacity
       FROM shelves s
       WHERE s.branch_id = $1 AND s.tenant_id = $2`,
      [branchId, tenantId]
    );
    return result.rows;
  }

  async ensureMainBranchForTenant(tenantId, userId = null, client = null) {
    if (!tenantId) return null;
    const db = client || pool;

    try {
      // 1. Check if any active branch already exists for this tenant
      const existing = await db.query(
        `SELECT id, tenant_id, name, code, address, contact_phone AS "contactPhone",
                city, state, pincode, branch_type AS "branchType", is_active AS "isActive",
                created_at AS "createdAt"
         FROM branches
         WHERE tenant_id = $1 AND is_active = true
         ORDER BY (CASE WHEN UPPER(code) = 'MAIN' THEN 0 ELSE 1 END), created_at ASC
         LIMIT 1`,
        [tenantId]
      );

      let branch = existing.rows[0] || null;

      // 2. If no active branch exists, safely create the default Main Branch
      if (!branch) {
        const insertRes = await db.query(
          `INSERT INTO branches (tenant_id, name, code, address, branch_type, operating_hours, is_active)
           VALUES ($1, 'Main Branch', 'MAIN', 'Main Library Branch', 'academic', '09:00 AM - 06:00 PM', true)
           ON CONFLICT (tenant_id, code) DO UPDATE
             SET is_active = true, updated_at = CURRENT_TIMESTAMP
           RETURNING id, tenant_id, name, code, address, contact_phone AS "contactPhone",
                     city, state, pincode, branch_type AS "branchType", is_active AS "isActive",
                     created_at AS "createdAt"`,
          [tenantId]
        );
        branch = insertRes.rows[0];
      }

      if (branch && branch.id) {
        // 3. Associate authenticated user if branch_id is currently NULL
        if (userId) {
          await db.query(
            `UPDATE users SET branch_id = $1 WHERE id = $2 AND branch_id IS NULL`,
            [branch.id, userId]
          );
        }

        // 4. Ensure tenant admins have their home branch set to the Main Branch if NULL
        await db.query(
          `UPDATE users
           SET branch_id = $1
           WHERE tenant_id = $2 AND role = 'tenant_admin' AND branch_id IS NULL`,
          [branch.id, tenantId]
        );
      }

      return branch;
    } catch (err) {
      console.error('Failed to ensure Main Branch for tenant:', tenantId, err);
      throw err;
    }
  }

  async getTenantTier(tenantId) {
    const result = await pool.query('SELECT subscription_tier FROM tenants WHERE id = $1', [tenantId]);
    return result.rows[0]?.subscription_tier || 'basic';
  }

  async getTenantMaxBranches(tenantId) {
    const result = await pool.query('SELECT max_branches FROM tenants WHERE id = $1', [tenantId]);
    return result.rows[0]?.max_branches ?? null;
  }

  async countActiveBranches(tenantId) {
    const result = await pool.query(
      'SELECT COUNT(*) AS count FROM branches WHERE tenant_id = $1 AND is_active = true',
      [tenantId]
    );
    return parseInt(result.rows[0].count, 10);
  }

  async insertBranch(tenantId, data) {
    const { name, code, address, contactPhone, city, state, pincode, branchType, managerId, operatingHours } = data;
    const isUuid = (val) => val && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(val);
    const safeManagerId = isUuid(managerId) ? managerId : null;

    const result = await pool.query(
      `INSERT INTO branches (tenant_id, name, code, address, contact_phone, city, state, pincode, branch_type, manager_id, operating_hours)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING id, tenant_id, name, code, address, contact_phone AS "contactPhone", city, state, pincode, branch_type AS "branchType", manager_id AS "managerId", operating_hours AS "operatingHours", is_active AS "isActive", created_at AS "createdAt"`,
      [
        tenantId,
        name.trim(),
        code.trim().toUpperCase(),
        address ? address.trim() : null,
        contactPhone ? contactPhone.trim() : null,
        city ? city.trim() : null,
        state ? state.trim() : null,
        pincode ? pincode.trim() : null,
        branchType || 'academic',
        safeManagerId,
        operatingHours || '09:00 AM - 06:00 PM'
      ]
    );
    return result.rows[0];
  }

  async updateBranch(tenantId, branchId, data) {
    const { name, code, address, contactPhone, city, state, pincode, branchType, managerId, operatingHours } = data;
    const isUuid = (val) => val && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(val);
    const safeManagerId = isUuid(managerId) ? managerId : null;

    const result = await pool.query(
      `UPDATE branches
       SET name = $1, code = $2, address = $3, contact_phone = $4, city = $5, state = $6, pincode = $7, branch_type = $8, manager_id = $9, operating_hours = COALESCE($10, operating_hours), updated_at = CURRENT_TIMESTAMP
       WHERE id = $11 AND tenant_id = $12
       RETURNING id, tenant_id, name, code, address, contact_phone AS "contactPhone", city, state, pincode, branch_type AS "branchType", manager_id AS "managerId", is_active AS "isActive", created_at AS "createdAt"`,
      [
        name.trim(),
        code.trim().toUpperCase(),
        address ? address.trim() : null,
        contactPhone ? contactPhone.trim() : null,
        city ? city.trim() : null,
        state ? state.trim() : null,
        pincode ? pincode.trim() : null,
        branchType || 'academic',
        safeManagerId,
        operatingHours || null,
        branchId,
        tenantId
      ]
    );
    return result.rows[0] || null;
  }

  async countAssignedStaff(tenantId, branchId) {
    const result = await pool.query(
      `SELECT COUNT(*) AS count FROM users WHERE branch_id = $1 AND tenant_id = $2 AND is_active = true`,
      [branchId, tenantId]
    );
    return parseInt(result.rows[0].count, 10);
  }

  async countAssignedCopies(tenantId, branchId) {
    const result = await pool.query(
      `SELECT COUNT(*) AS count FROM book_copies WHERE branch_id = $1 AND tenant_id = $2`,
      [branchId, tenantId]
    );
    return parseInt(result.rows[0].count, 10);
  }

  async deactivateBranch(tenantId, branchId) {
    const result = await pool.query(
      `UPDATE branches SET is_active = false WHERE id = $1 AND tenant_id = $2 RETURNING id`,
      [branchId, tenantId]
    );
    return result.rows[0] || null;
  }

  async verifyBranchesActive(tenantId, branchIds, client = pool) {
    const result = await client.query(
      `SELECT id FROM branches WHERE id = ANY($1) AND tenant_id = $2 AND is_active = true`,
      [branchIds, tenantId]
    );
    return result.rows.length === branchIds.length;
  }

  async bulkRelocateCopies(tenantId, fromBranchId, targetBranchId, copyIds, client = pool) {
    const result = await client.query(
      `UPDATE book_copies
       SET branch_id = $1, rack_location_id = NULL
       WHERE id = ANY($2) AND branch_id = $3 AND tenant_id = $4
       RETURNING id, barcode`,
      [targetBranchId, copyIds, fromBranchId, tenantId]
    );
    return result.rows;
  }

  async bulkRecordCompletedTransfers(tenantId, fromBranchId, targetBranchId, copies, userId, reason, client = pool) {
    for (const copy of copies) {
      await client.query(
        `INSERT INTO book_transfers (tenant_id, from_branch_id, to_branch_id, copy_id, requested_by, approved_by, status, reason)
         VALUES ($1, $2, $3, $4, $5, $5, 'completed', $6)`,
        [tenantId, fromBranchId, targetBranchId, copy.id, userId, reason || 'Branch Inventory Transfer']
      );
    }
  }
}

module.exports = new BranchesRepository();
