const rolesService = require('./roles.service');

/**
 * Roles Controller
 * Single Responsibility: HTTP extraction and responses for roles and permissions catalog.
 */
class RolesController {
  async getPermissions(req, res) {
    try {
      const permissions = await rolesService.getPermissionsCatalog();
      res.json(permissions);
    } catch (err) {
      console.error('List permissions error:', err);
      res.status(500).json({ error: 'Internal server error fetching permissions catalog' });
    }
  }

  async listRoles(req, res) {
    try {
      const roles = await rolesService.listRoles(req.tenantId);
      res.json(roles);
    } catch (err) {
      console.error('List roles error:', err);
      res.status(500).json({ error: 'Internal server error fetching roles' });
    }
  }

  async getRole(req, res) {
    try {
      const role = await rolesService.getRole(req.tenantId, req.params.id);
      res.json(role);
    } catch (err) {
      console.error('Get role error:', err);
      res.status(500).json({ error: 'Internal server error fetching role' });
    }
  }

  async updateRolePermissions(req, res) {
    try {
      const result = await rolesService.updateRolePermissions(
        req.tenantId,
        req.user.userId,
        req.params.id,
        req.body.permissions,
        req.ip
      );
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.json(result);
    } catch (err) {
      console.error('Update role permissions error:', err);
      res.status(500).json({ error: 'Internal server error updating role permissions' });
    }
  }

  async resetRolePermissions(req, res) {
    try {
      const result = await rolesService.resetRolePermissions(req.tenantId, req.user.userId, req.params.id, req.ip);
      res.json(result);
    } catch (err) {
      console.error('Reset role permissions error:', err);
      res.status(500).json({ error: 'Internal server error resetting role permissions' });
    }
  }
}

module.exports = new RolesController();
