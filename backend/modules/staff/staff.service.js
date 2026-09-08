const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const pool = require('../../db/pool');
const staffRepository = require('./staff.repository');
const { ALLOWED_STAFF_ROLES, ROLE_PERMISSIONS_MAP } = require('./staff.constants');
const { logAction } = require('../../utils/audit');

/**
 * Staff Service
 * Single Responsibility: Staff domain operations, permissions matrix configuration, invitations, and audit logging.
 */
class StaffService {
  async getDashboard(tenantId, branchId = null) {
    const row = await staffRepository.getDashboardMetrics(tenantId, branchId);
    return {
      totalStaff: parseInt(row.totalStaff, 10) || 0,
      activeStaff: parseInt(row.activeStaff, 10) || 0,
      suspendedStaff: parseInt(row.suspendedStaff, 10) || 0,
      librariansCount: parseInt(row.librariansCount, 10) || 0,
      assistantsCount: parseInt(row.assistantsCount, 10) || 0,
      pendingInvitations: parseInt(row.pendingInvitations, 10) || 0
    };
  }

  async getRolesPermissions(tenantId) {
    const allPermissions = await staffRepository.getAllPermissions();
    const tenantCustomRows = await staffRepository.getTenantCustomPermissions(tenantId);

    const tenantCustomMap = {};
    for (const row of tenantCustomRows) {
      if (!tenantCustomMap[row.role]) tenantCustomMap[row.role] = [];
      tenantCustomMap[row.role].push(row.permission_id);
    }

    const defaultMap = {
      tenant_admin: [...ROLE_PERMISSIONS_MAP.tenant_admin],
      librarian: [...ROLE_PERMISSIONS_MAP.librarian],
      assistant_librarian: [...ROLE_PERMISSIONS_MAP.assistant_librarian]
    };

    const defaultPermRows = await staffRepository.getDefaultRolePermissions();
    for (const row of defaultPermRows) {
      if (!defaultMap[row.role]) defaultMap[row.role] = [];
      if (!defaultMap[row.role].includes(row.permission_id)) {
        defaultMap[row.role].push(row.permission_id);
      }
    }

    const rolesConfig = [
      { role: 'tenant_admin', label: 'Tenant Administrator', description: 'Full administrative access across all library settings, catalog, staff, and financial operations.' },
      { role: 'librarian', label: 'Senior Librarian', description: 'Catalog management, member administration, circulation, reservations, fines, and basic reporting.' },
      { role: 'assistant_librarian', label: 'Assistant Librarian', description: 'Front-desk circulation desk operations, barcode scanning, issue/return/renew, and loans.' }
    ];

    const roles = rolesConfig.map(r => {
      const isCustomized = !!(tenantCustomMap[r.role] && tenantCustomMap[r.role].length > 0);
      const perms = isCustomized ? tenantCustomMap[r.role] : (defaultMap[r.role] || []);
      const defaults = defaultMap[r.role] || [];
      return {
        role: r.role,
        label: r.label,
        description: r.description,
        isCustomized,
        permissionsCount: perms.length,
        permissions: perms,
        defaultPermissions: defaults
      };
    });

    return { roles, allPermissions };
  }

  async updateRolesPermissions({ tenantId, user, role, permissions }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      await client.query(`
        CREATE TABLE IF NOT EXISTS tenant_role_permissions (
          tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
          role VARCHAR(50) NOT NULL,
          permission_id VARCHAR(100) NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (tenant_id, role, permission_id)
        )
      `);

      await client.query(
        `DELETE FROM tenant_role_permissions WHERE tenant_id = $1 AND role = $2`,
        [tenantId, role]
      );

      for (const permId of permissions) {
        if (typeof permId === 'string' && permId.trim()) {
          await client.query(
            `INSERT INTO tenant_role_permissions (tenant_id, role, permission_id)
             VALUES ($1, $2, $3)
             ON CONFLICT DO NOTHING`,
            [tenantId, role, permId.trim()]
          );
        }
      }

      await logAction({
        tenantId,
        userId: user?.id || user?.userId,
        staffName: user?.full_name || user?.name || 'Admin',
        action: 'ROLE_PERMISSIONS_UPDATED',
        resourceType: 'Role Permissions',
        details: { role, permissionsCount: permissions.length, permissions }
      });

      await client.query('COMMIT');

      return {
        message: `Permissions updated successfully for role ${role}`,
        role,
        permissionsCount: permissions.length,
        permissions
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async resetRolesPermissions({ tenantId, user, role }) {
    await pool.query(
      `DELETE FROM tenant_role_permissions WHERE tenant_id = $1 AND role = $2`,
      [tenantId, role]
    );

    await logAction({
      tenantId,
      userId: user?.id || user?.userId,
      staffName: user?.full_name || user?.name || 'Admin',
      action: 'ROLE_PERMISSIONS_RESET_DEFAULT',
      resourceType: 'Role Permissions',
      details: { role }
    });

    return { message: `Permissions for ${role} have been reset to system defaults.` };
  }

  async listInvitations(tenantId, branchId = null) {
    return staffRepository.getInvitations(tenantId, branchId);
  }

  async inviteStaff({ tenantId, user, name, email, role, branchId, ipAddress }) {
    const token = `INV-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const invitation = await staffRepository.createInvitation({
      tenantId,
      branchId,
      email,
      name,
      role,
      invitedBy: user.userId,
      token,
      expiresAt
    });

    await logAction({
      tenantId,
      userId: user.userId,
      action: 'STAFF_INVITE',
      resourceType: 'staff_invitations',
      resourceId: invitation.id,
      details: { email, role },
      ipAddress
    });

    return invitation;
  }

  async resendInvitation({ tenantId, id }) {
    const token = `INV-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    return staffRepository.resendInvitation({ tenantId, id, token, expiresAt });
  }

  async revokeInvitation({ tenantId, id }) {
    return staffRepository.revokeInvitation({ tenantId, id });
  }

  async getActivity(tenantId, branchId = null) {
    return staffRepository.getActivity(tenantId, branchId);
  }

  async exportCsv(tenantId) {
    const rows = await staffRepository.getStaffForExport(tenantId);
    let csvContent = 'ID,Full Name,Email,Role,Branch,Status,Joined Date\n';
    rows.forEach(r => {
      csvContent += `"${r.id}","${r.full_name}","${r.email}","${r.role}","${r.branch_name}","${r.is_active ? 'Active' : 'Suspended'}","${r.created_at.toISOString().split('T')[0]}"\n`;
    });
    return csvContent;
  }

  async listStaff({ tenantId, page = 1, limit = 20, search = '', roleFilter = '', branchFilter = '', statusFilter = '' }) {
    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    const offset = (pageNum - 1) * limitNum;

    const { total, rows } = await staffRepository.listStaff({
      tenantId,
      limit: limitNum,
      offset,
      search,
      roleFilter,
      branchFilter,
      statusFilter
    });

    return {
      data: rows,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum)
      }
    };
  }

  async getStaffDetails(tenantId, id) {
    const staff = await staffRepository.getStaffById(tenantId, id);
    if (!staff) return null;

    const branchAccess = await staffRepository.getBranchAccess(tenantId, id);
    const logs = await staffRepository.getStaffAuditLogs(tenantId, id);

    let rolePerms = ROLE_PERMISSIONS_MAP[staff.role] || [];
    const custom = await staffRepository.getCustomPermissionsForRole(tenantId, staff.role);
    if (custom) {
      rolePerms = custom;
    }

    return {
      ...staff,
      permissions: rolePerms,
      assignedBranches: branchAccess,
      activityLogs: logs
    };
  }

  async createStaff({ tenantId, user, name, email, phone, phoneNumber, password, role, branchId, branchIds, ipAddress }) {
    const cleanPhone = (phone || phoneNumber || '').trim() || null;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const defaultPassword = password || 'Staff@12345';
      const passwordHash = await bcrypt.hash(defaultPassword, 10);

      const userRes = await client.query(
        `INSERT INTO users (tenant_id, branch_id, email, phone_number, password_hash, full_name, role, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, true)
         RETURNING id, full_name AS "name", email, phone_number AS "phone", role, branch_id AS "branchId", created_at AS "createdAt"`,
        [tenantId, branchId || null, email.trim().toLowerCase(), cleanPhone, passwordHash, name.trim(), role]
      );

      const newStaff = userRes.rows[0];

      if (branchIds && Array.isArray(branchIds) && branchIds.length > 0) {
        for (const bId of branchIds) {
          await client.query(
            `INSERT INTO user_branch_access (tenant_id, user_id, branch_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
            [tenantId, newStaff.id, bId]
          );
        }
      }

      await client.query('COMMIT');

      await logAction({
        tenantId,
        userId: user.userId,
        action: 'STAFF_CREATE',
        resourceType: 'users',
        resourceId: newStaff.id,
        details: { email, role },
        ipAddress
      });

      return newStaff;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async updateStaff({ tenantId, user, id, name, email, phone, phoneNumber, role, branchId, branchIds, ipAddress }) {
    const cleanPhone = (phone || phoneNumber || '').trim() || null;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const result = await client.query(
        `UPDATE users
         SET full_name = $1, email = $2, phone_number = $3, role = $4, branch_id = $5
         WHERE id = $6 AND tenant_id = $7 AND role = ANY($8)
         RETURNING id, full_name AS "name", email, phone_number AS "phone", role, branch_id AS "branchId"`,
        [name.trim(), email.trim().toLowerCase(), cleanPhone, role, branchId || null, id, tenantId, ALLOWED_STAFF_ROLES]
      );

      if (result.rows.length === 0) {
        await client.query('ROLLBACK');
        return null;
      }

      await client.query(
        `UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE user_id = $1 AND revoked_at IS NULL`,
        [id]
      );

      if (branchIds && Array.isArray(branchIds)) {
        await client.query(`DELETE FROM user_branch_access WHERE tenant_id = $1 AND user_id = $2`, [tenantId, id]);
        for (const bId of branchIds) {
          await client.query(
            `INSERT INTO user_branch_access (tenant_id, user_id, branch_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
            [tenantId, id, bId]
          );
        }
      }

      await client.query('COMMIT');

      await logAction({
        tenantId,
        userId: user.userId,
        action: 'STAFF_UPDATE',
        resourceType: 'users',
        resourceId: id,
        details: { email, role },
        ipAddress
      });

      return result.rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async suspendStaff({ tenantId, user, id, action, ipAddress }) {
    const isActivate = action === 'activate';

    const result = await pool.query(
      `UPDATE users
       SET is_active = $1
       WHERE id = $2 AND tenant_id = $3 AND role = ANY($4)
       RETURNING id, full_name AS "name", is_active AS "isActive"`,
      [isActivate, id, tenantId, ALLOWED_STAFF_ROLES]
    );

    if (result.rows.length === 0) {
      return null;
    }

    if (!isActivate) {
      await pool.query(
        `UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE user_id = $1 AND revoked_at IS NULL`,
        [id]
      );
    }

    await logAction({
      tenantId,
      userId: user.userId,
      action: isActivate ? 'STAFF_ACTIVATE' : 'STAFF_SUSPEND',
      resourceType: 'users',
      resourceId: id,
      details: { action },
      ipAddress
    });

    return result.rows[0];
  }

  async deactivateStaff({ tenantId, user, id, ipAddress }) {
    const result = await pool.query(
      `UPDATE users SET is_active = false WHERE id = $1 AND tenant_id = $2 AND role = ANY($3) RETURNING id`,
      [id, tenantId, ALLOWED_STAFF_ROLES]
    );

    if (result.rows.length === 0) {
      return null;
    }

    await pool.query(
      `UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE user_id = $1 AND revoked_at IS NULL`,
      [id]
    );

    await logAction({
      tenantId,
      userId: user.userId,
      action: 'STAFF_DEACTIVATE',
      resourceType: 'users',
      resourceId: id,
      details: {},
      ipAddress
    });

    return { id, deactivated: true };
  }
}

module.exports = new StaffService();
