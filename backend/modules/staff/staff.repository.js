const pool = require('../../db/pool');
const { ALLOWED_STAFF_ROLES, ROLE_PERMISSIONS_MAP } = require('./staff.constants');

/**
 * Staff Repository
 * Single Responsibility: Pure database queries for staff directory, permissions, invitations, and activity.
 */
class StaffRepository {
  async getDashboardMetrics(tenantId, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bId = isUuid ? branchId : null;
    const bFilter = bId ? `AND u.branch_id = '${bId}'` : '';
    const siFilter = bId ? `AND si.branch_id = '${bId}'` : '';

    const statsRes = await pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE u.role = ANY($2)) AS "totalStaff",
         COUNT(*) FILTER (WHERE u.role = ANY($2) AND u.is_active = true) AS "activeStaff",
         COUNT(*) FILTER (WHERE u.role = ANY($2) AND u.is_active = false) AS "suspendedStaff",
         COUNT(*) FILTER (WHERE u.role = 'librarian' AND u.is_active = true) AS "librariansCount",
         COUNT(*) FILTER (WHERE u.role = 'assistant_librarian' AND u.is_active = true) AS "assistantsCount",
         (SELECT COUNT(*) FROM staff_invitations si WHERE si.tenant_id = $1 AND si.status = 'pending' ${siFilter}) AS "pendingInvitations"
       FROM users u
       WHERE u.tenant_id = $1 ${bFilter}`,
      [tenantId, ALLOWED_STAFF_ROLES]
    );
    return statsRes.rows[0];
  }

  async getAllPermissions() {
    const res = await pool.query(
      `SELECT id, name, domain, description FROM permissions ORDER BY domain ASC, name ASC`
    );
    return res.rows;
  }

  async getTenantCustomPermissions(tenantId) {
    try {
      const res = await pool.query(
        `SELECT role, permission_id FROM tenant_role_permissions WHERE tenant_id = $1`,
        [tenantId]
      );
      return res.rows;
    } catch (e) {
      console.warn('tenant_role_permissions table check:', e.message);
      return [];
    }
  }

  async getDefaultRolePermissions() {
    try {
      const res = await pool.query(
        `SELECT role, permission_id FROM role_permissions WHERE role = ANY($1)`,
        [['tenant_admin', 'librarian', 'assistant_librarian']]
      );
      return res.rows;
    } catch (e) {
      return [];
    }
  }

  async getInvitations(tenantId, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bFilter = isUuid ? `AND si.branch_id = '${branchId}'` : '';
    const result = await pool.query(
      `SELECT si.id, si.email, si.full_name AS "name", si.role, si.status, si.token, si.expires_at AS "expiresAt", si.created_at AS "createdAt",
              br.name AS "branchName", u.full_name AS "invitedByName"
       FROM staff_invitations si
       LEFT JOIN branches br ON br.id = si.branch_id
       LEFT JOIN users u ON u.id = si.invited_by
       WHERE si.tenant_id = $1 ${bFilter}
       ORDER BY si.created_at DESC`,
      [tenantId]
    );
    return result.rows;
  }

  async createInvitation({ tenantId, branchId, email, name, role, invitedBy, token, expiresAt }) {
    const result = await pool.query(
      `INSERT INTO staff_invitations (tenant_id, branch_id, email, full_name, role, status, invited_by, token, expires_at)
       VALUES ($1, $2, $3, $4, $5, 'pending', $6, $7, $8)
       RETURNING id, email, full_name AS "name", role, status, token, expires_at AS "expiresAt"`,
      [tenantId, branchId || null, email.trim().toLowerCase(), name.trim(), role, invitedBy, token, expiresAt]
    );
    return result.rows[0];
  }

  async resendInvitation({ tenantId, id, token, expiresAt }) {
    const result = await pool.query(
      `UPDATE staff_invitations
       SET token = $1, expires_at = $2, status = 'pending', created_at = CURRENT_TIMESTAMP
       WHERE id = $3 AND tenant_id = $4
       RETURNING id, email, token, expires_at AS "expiresAt"`,
      [token, expiresAt, id, tenantId]
    );
    return result.rows[0] || null;
  }

  async revokeInvitation({ tenantId, id }) {
    const result = await pool.query(
      `UPDATE staff_invitations SET status = 'revoked' WHERE id = $1 AND tenant_id = $2 RETURNING id`,
      [id, tenantId]
    );
    return result.rows[0] || null;
  }

  async getActivity(tenantId, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bFilter = isUuid ? `AND (al.branch_id = '${branchId}' OR u.branch_id = '${branchId}')` : '';
    const result = await pool.query(
      `SELECT al.id, al.action, al.resource_type AS "resourceType", al.resource_id AS "resourceId",
              al.details, al.timestamp, al.ip_address AS "ipAddress",
              u.full_name AS "staffName", u.email AS "staffEmail", u.role AS "staffRole"
       FROM audit_logs al
       JOIN users u ON u.id = al.user_id
       WHERE al.tenant_id = $1 AND u.role = ANY($2) ${bFilter}
       ORDER BY al.timestamp DESC
       LIMIT 50`,
      [tenantId, ALLOWED_STAFF_ROLES]
    );
    return result.rows;
  }

  async getStaffForExport(tenantId) {
    const result = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.role, COALESCE(br.name, 'Main Branch') AS branch_name, u.is_active, u.created_at
       FROM users u
       LEFT JOIN branches br ON br.id = u.branch_id
       WHERE u.tenant_id = $1 AND u.role = ANY($2)
       ORDER BY u.created_at DESC`,
      [tenantId, ALLOWED_STAFF_ROLES]
    );
    return result.rows;
  }

  async listStaff({ tenantId, limit, offset, search, roleFilter, branchFilter, statusFilter }) {
    let whereConditions = [`u.tenant_id = $1`, `u.role = ANY($2)`];
    const queryParams = [tenantId, ALLOWED_STAFF_ROLES];
    let paramIndex = 3;

    if (search) {
      whereConditions.push(`(u.full_name ILIKE $${paramIndex} OR u.email ILIKE $${paramIndex} OR u.phone_number ILIKE $${paramIndex} OR u.id::text ILIKE $${paramIndex})`);
      queryParams.push(`%${search}%`);
      paramIndex++;
    }

    if (roleFilter && ALLOWED_STAFF_ROLES.includes(roleFilter)) {
      whereConditions.push(`u.role = $${paramIndex}`);
      queryParams.push(roleFilter);
      paramIndex++;
    }

    if (branchFilter) {
      whereConditions.push(`(u.branch_id = $${paramIndex} OR EXISTS (SELECT 1 FROM user_branch_access uba WHERE uba.user_id = u.id AND uba.branch_id = $${paramIndex}))`);
      queryParams.push(branchFilter);
      paramIndex++;
    }

    if (statusFilter) {
      if (statusFilter === 'active') whereConditions.push(`u.is_active = true`);
      if (statusFilter === 'suspended' || statusFilter === 'inactive') whereConditions.push(`u.is_active = false`);
    }

    const whereClause = whereConditions.join(' AND ');

    const countRes = await pool.query(`SELECT COUNT(*) AS total FROM users u WHERE ${whereClause}`, queryParams);
    const total = parseInt(countRes.rows[0].total, 10) || 0;

    queryParams.push(limit, offset);
    const dataRes = await pool.query(
      `SELECT
         u.id, u.full_name AS "name", u.email, u.phone_number AS "phone", u.role, u.is_active AS "isActive",
         u.branch_id AS "branchId", u.created_at AS "createdAt",
         br.name AS "branchName",
         (SELECT ARRAY_AGG(uba.branch_id) FROM user_branch_access uba WHERE uba.user_id = u.id AND uba.tenant_id = $1) AS "accessibleBranchIds"
       FROM users u
       LEFT JOIN branches br ON br.id = u.branch_id
       WHERE ${whereClause}
       ORDER BY u.created_at DESC
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      queryParams
    );

    return { total, rows: dataRes.rows };
  }

  async getStaffById(tenantId, id) {
    const staffRes = await pool.query(
      `SELECT u.id, u.full_name AS "name", u.email, u.phone_number AS "phone", u.role, u.is_active AS "isActive",
              u.branch_id AS "branchId", u.created_at AS "createdAt", br.name AS "branchName"
       FROM users u
       LEFT JOIN branches br ON br.id = u.branch_id
       WHERE u.id = $1 AND u.tenant_id = $2 AND u.role = ANY($3)`,
      [id, tenantId, ALLOWED_STAFF_ROLES]
    );
    return staffRes.rows[0] || null;
  }

  async getBranchAccess(tenantId, userId) {
    const branchAccessRes = await pool.query(
      `SELECT uba.branch_id AS "branchId", br.name AS "branchName", br.code AS "branchCode"
       FROM user_branch_access uba
       JOIN branches br ON br.id = uba.branch_id
       WHERE uba.tenant_id = $1 AND uba.user_id = $2`,
      [tenantId, userId]
    );
    return branchAccessRes.rows;
  }

  async getStaffAuditLogs(tenantId, userId) {
    const logsRes = await pool.query(
      `SELECT id, action, resource_type AS "resourceType", details, timestamp
       FROM audit_logs
       WHERE tenant_id = $1 AND user_id = $2
       ORDER BY timestamp DESC
       LIMIT 20`,
      [tenantId, userId]
    );
    return logsRes.rows;
  }

  async getCustomPermissionsForRole(tenantId, role) {
    try {
      const customPermsRes = await pool.query(
        `SELECT permission_id FROM tenant_role_permissions WHERE tenant_id = $1 AND role = $2`,
        [tenantId, role]
      );
      if (customPermsRes.rows.length > 0) {
        return customPermsRes.rows.map(r => r.permission_id);
      }
    } catch (e) {}
    return null;
  }
}

module.exports = new StaffRepository();
