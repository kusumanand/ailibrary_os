const pool = require('../../db/pool');

/**
 * Roles & Permissions Repository
 * Single Responsibility: Database operations for role permissions, tenant customizations, and permissions catalog.
 */
class RolesRepository {
  async getPermissionsCatalog() {
    const result = await pool.query(
      `SELECT id, name, domain, description FROM permissions ORDER BY domain ASC, name ASC`
    );
    return result.rows;
  }

  async getRolePermissionsData(tenantId) {
    const [rolesRes, customPermsRes] = await Promise.all([
      pool.query(`
        SELECT rp.role, array_agg(rp.permission_id ORDER BY rp.permission_id) as permissions
        FROM role_permissions rp
        WHERE rp.role IN ('tenant_admin', 'librarian', 'assistant_librarian')
        GROUP BY rp.role
      `),
      pool.query(`
        SELECT role, array_agg(permission_id ORDER BY permission_id) as permissions
        FROM tenant_role_permissions
        WHERE tenant_id = $1
        GROUP BY role
      `, [tenantId])
    ]);
    return { rolesRows: rolesRes.rows, customPermsRows: customPermsRes.rows };
  }

  async getSingleRoleData(tenantId, roleId) {
    const [baseRes, customRes] = await Promise.all([
      pool.query('SELECT permission_id FROM role_permissions WHERE role = $1', [roleId]),
      pool.query('SELECT permission_id FROM tenant_role_permissions WHERE tenant_id = $1 AND role = $2', [tenantId, roleId])
    ]);
    return { baseRows: baseRes.rows, customRows: customRes.rows };
  }

  async updateRolePermissionsTx(tenantId, roleId, permissions) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('DELETE FROM tenant_role_permissions WHERE tenant_id = $1 AND role = $2', [tenantId, roleId]);

      for (const permId of permissions) {
        await client.query(
          'INSERT INTO tenant_role_permissions (tenant_id, role, permission_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
          [tenantId, roleId, permId]
        );
      }

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async resetRolePermissions(tenantId, roleId) {
    await pool.query('DELETE FROM tenant_role_permissions WHERE tenant_id = $1 AND role = $2', [tenantId, roleId]);
  }
}

module.exports = new RolesRepository();
