const rolesRepository = require('./roles.repository');
const { logAction } = require('../../utils/audit');

const DEFAULT_ROLE_DESCRIPTIONS = {
  tenant_admin: 'Full administrative access and policy management for the entire tenant library organization',
  librarian: 'Operations manager with book cataloging, member processing, circulation, and reporting access',
  assistant_librarian: 'Front desk assistant handling circulation issue/return kiosk and basic catalog inquiries'
};

/**
 * Roles Service
 * Single Responsibility: Business logic for role definitions, permission matrix calculations, and audit logging.
 */
class RolesService {
  async getPermissionsCatalog() {
    return rolesRepository.getPermissionsCatalog();
  }

  async listRoles(tenantId) {
    const { rolesRows, customPermsRows } = await rolesRepository.getRolePermissionsData(tenantId);

    const customMap = {};
    customPermsRows.forEach(r => {
      customMap[r.role] = r.permissions;
    });

    return ['tenant_admin', 'librarian', 'assistant_librarian'].map(role => {
      const baseRow = rolesRows.find(r => r.role === role);
      const isCustomized = Boolean(customMap[role]);
      const activePermissions = isCustomized ? customMap[role] : (baseRow?.permissions || []);

      return {
        id: role,
        role,
        name: role.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase()),
        description: DEFAULT_ROLE_DESCRIPTIONS[role] || 'Library staff role',
        isCustomized,
        permissionsCount: activePermissions.length,
        permissions: activePermissions,
        defaultPermissions: baseRow?.permissions || []
      };
    });
  }

  async getRole(tenantId, roleId) {
    const { baseRows, customRows } = await rolesRepository.getSingleRoleData(tenantId, roleId);
    const isCustomized = customRows.length > 0;
    const permissions = isCustomized
      ? customRows.map(r => r.permission_id)
      : baseRows.map(r => r.permission_id);

    return {
      id: roleId,
      role: roleId,
      name: roleId.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase()),
      description: DEFAULT_ROLE_DESCRIPTIONS[roleId] || 'Library staff role',
      isCustomized,
      permissionsCount: permissions.length,
      permissions
    };
  }

  async updateRolePermissions(tenantId, userId, roleId, permissions, ip) {
    if (!['tenant_admin', 'librarian', 'assistant_librarian'].includes(roleId)) {
      return { error: 'Invalid role', status: 400 };
    }
    if (!Array.isArray(permissions)) {
      return { error: 'permissions must be an array of permission IDs', status: 400 };
    }

    await rolesRepository.updateRolePermissionsTx(tenantId, roleId, permissions);

    await logAction({
      tenantId,
      userId,
      action: 'ROLE_PERMISSIONS_UPDATE',
      resourceType: 'roles',
      resourceId: roleId,
      details: { permissionsCount: permissions.length },
      ipAddress: ip
    });

    return {
      success: true,
      role: roleId,
      isCustomized: true,
      permissionsCount: permissions.length,
      permissions
    };
  }

  async resetRolePermissions(tenantId, userId, roleId, ip) {
    await rolesRepository.resetRolePermissions(tenantId, roleId);

    await logAction({
      tenantId,
      userId,
      action: 'ROLE_PERMISSIONS_RESET',
      resourceType: 'roles',
      resourceId: roleId,
      details: {},
      ipAddress: ip
    });

    return { success: true, message: `Role ${roleId} reset to system default permissions.` };
  }
}

module.exports = new RolesService();
