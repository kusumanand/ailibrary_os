const staffService = require('./staff.service');
const { ALLOWED_STAFF_ROLES } = require('./staff.constants');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Staff Controller
 * Single Responsibility: Request extraction, HTTP status codes, and response serialization.
 */
class StaffController {
  async getDashboard(req, res) {
    try {
      const rawBranch = req.query.branchId || req.branchId || null;
      const branchId = (rawBranch && rawBranch !== 'all' && rawBranch !== 'undefined') ? rawBranch : null;
      const data = await staffService.getDashboard(req.tenantId, branchId);
      res.json(data);
    } catch (err) {
      console.error('Staff dashboard error:', err);
      res.status(500).json({ error: 'Internal server error fetching staff dashboard statistics' });
    }
  }

  async getRolesPermissions(req, res) {
    try {
      const data = await staffService.getRolesPermissions(req.tenantId);
      res.json(data);
    } catch (err) {
      console.error('Roles & permissions fetch error:', err);
      res.status(500).json({ error: 'Internal server error fetching roles and permissions' });
    }
  }

  async updateRolesPermissions(req, res) {
    const { role, permissions } = req.body;

    if (!role || !ALLOWED_STAFF_ROLES.includes(role)) {
      return res.status(400).json({ error: `Role must be one of: ${ALLOWED_STAFF_ROLES.join(', ')}` });
    }

    if (!Array.isArray(permissions)) {
      return res.status(400).json({ error: 'Permissions must be an array of permission IDs' });
    }

    try {
      const result = await staffService.updateRolesPermissions({
        tenantId: req.tenantId,
        user: req.user,
        role,
        permissions
      });
      res.json(result);
    } catch (err) {
      console.error('Update role permissions error:', err);
      res.status(500).json({ error: err.message || 'Internal server error updating role permissions' });
    }
  }

  async resetRolesPermissions(req, res) {
    const { role } = req.body;
    if (!role || !ALLOWED_STAFF_ROLES.includes(role)) {
      return res.status(400).json({ error: `Role must be one of: ${ALLOWED_STAFF_ROLES.join(', ')}` });
    }

    try {
      const result = await staffService.resetRolesPermissions({
        tenantId: req.tenantId,
        user: req.user,
        role
      });
      res.json(result);
    } catch (err) {
      console.error('Reset role permissions error:', err);
      res.status(500).json({ error: err.message || 'Internal server error resetting role permissions' });
    }
  }

  async listInvitations(req, res) {
    try {
      const rawBranch = req.query.branchId || req.branchId || null;
      const branchId = (rawBranch && rawBranch !== 'all') ? rawBranch : null;
      const rows = await staffService.listInvitations(req.tenantId, branchId);
      res.json(rows);
    } catch (err) {
      console.error('List staff invitations error:', err);
      res.status(500).json({ error: 'Internal server error fetching invitations' });
    }
  }

  async inviteStaff(req, res) {
    const { name, email, role, branchId } = req.body;

    if (!name || !email || !role) {
      return res.status(400).json({ error: 'Full name, email, and role are required' });
    }
    if (!ALLOWED_STAFF_ROLES.includes(role)) {
      return res.status(400).json({ error: `Role must be one of: ${ALLOWED_STAFF_ROLES.join(', ')}` });
    }

    try {
      const invitation = await staffService.inviteStaff({
        tenantId: req.tenantId,
        user: req.user,
        name,
        email,
        role,
        branchId: branchId || req.branchId || null,
        ipAddress: req.ip
      });
      res.status(201).json(invitation);
    } catch (err) {
      if (err.code === '23505') {
        return res.status(409).json({ error: 'A pending invitation for this email already exists' });
      }
      console.error('Invite staff error:', err);
      res.status(500).json({ error: 'Internal server error creating staff invitation' });
    }
  }

  async resendInvitation(req, res) {
    try {
      const invitation = await staffService.resendInvitation({
        tenantId: req.tenantId,
        id: req.params.id
      });

      if (!invitation) {
        return res.status(404).json({ error: 'Invitation record not found' });
      }

      res.json({ message: 'Invitation resent successfully', invitation });
    } catch (err) {
      console.error('Resend invitation error:', err);
      res.status(500).json({ error: 'Internal server error resending invitation' });
    }
  }

  async revokeInvitation(req, res) {
    try {
      const revoked = await staffService.revokeInvitation({
        tenantId: req.tenantId,
        id: req.params.id
      });

      if (!revoked) {
        return res.status(404).json({ error: 'Invitation record not found' });
      }

      res.json({ id: req.params.id, revoked: true });
    } catch (err) {
      console.error('Revoke invitation error:', err);
      res.status(500).json({ error: 'Internal server error revoking invitation' });
    }
  }

  async getActivity(req, res) {
    try {
      const rawBranch = req.query.branchId || req.branchId || null;
      const branchId = (rawBranch && rawBranch !== 'all') ? rawBranch : null;
      const rows = await staffService.getActivity(req.tenantId, branchId);
      res.json(rows);
    } catch (err) {
      console.error('Staff activity error:', err);
      res.status(500).json({ error: 'Internal server error fetching staff activity logs' });
    }
  }

  async exportCsv(req, res) {
    try {
      const csvContent = await staffService.exportCsv(req.tenantId);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="staff_directory.csv"');
      res.send(csvContent);
    } catch (err) {
      console.error('Export staff error:', err);
      res.status(500).json({ error: 'Internal server error exporting staff dataset' });
    }
  }

  async listStaff(req, res) {
    try {
      const rawBranch = req.query.branchId || req.branchId || null;
      const branchFilter = (rawBranch && rawBranch !== 'all' && rawBranch !== 'undefined') ? rawBranch : null;
      const result = await staffService.listStaff({
        tenantId: req.tenantId,
        page: req.query.page,
        limit: req.query.limit,
        search: req.query.search || req.query.q,
        roleFilter: req.query.role,
        branchFilter,
        statusFilter: req.query.status
      });
      res.json(result);
    } catch (err) {
      console.error('List staff error:', err);
      res.status(500).json({ error: 'Internal server error listing staff directory' });
    }
  }

  async getStaffDetails(req, res) {
    try {
      const staff = await staffService.getStaffDetails(req.tenantId, req.params.id);
      if (!staff) {
        return res.status(404).json({ error: 'Staff member not found' });
      }
      res.json(staff);
    } catch (err) {
      console.error('Get staff details error:', err);
      res.status(500).json({ error: 'Internal server error fetching staff details' });
    }
  }

  async createStaff(req, res) {
    const { name, email, phone, phoneNumber, password, role, branchId, branchIds } = req.body;

    if (!name || !email || !role) {
      return res.status(400).json({ error: 'Name, email, and role are required' });
    }
    if (!ALLOWED_STAFF_ROLES.includes(role)) {
      return res.status(400).json({ error: `Role must be one of: ${ALLOWED_STAFF_ROLES.join(', ')}` });
    }
    if (role === 'super_admin') {
      return res.status(403).json({ error: 'Privilege escalation blocked: Cannot grant super_admin role' });
    }

    try {
      const newStaff = await staffService.createStaff({
        tenantId: req.tenantId,
        user: req.user,
        name,
        email,
        phone,
        phoneNumber,
        password,
        role,
        branchId: branchId || req.branchId || null,
        branchIds,
        ipAddress: req.ip
      });
      res.status(201).json(newStaff);
    } catch (err) {
      if (err.code === '23505') {
        return res.status(409).json({ error: 'A staff account with this email already exists' });
      }
      console.error('Create staff error:', err);
      res.status(500).json({ error: 'Internal server error creating staff account' });
    }
  }

  async updateStaff(req, res) {
    const { name, email, phone, phoneNumber, role, branchId, branchIds } = req.body;

    if (!name || !email || !role) {
      return res.status(400).json({ error: 'Name, email, and role are required' });
    }
    if (!ALLOWED_STAFF_ROLES.includes(role)) {
      return res.status(400).json({ error: `Role must be one of: ${ALLOWED_STAFF_ROLES.join(', ')}` });
    }

    try {
      const updated = await staffService.updateStaff({
        tenantId: req.tenantId,
        user: req.user,
        id: req.params.id,
        name,
        email,
        phone,
        phoneNumber,
        role,
        branchId,
        branchIds,
        ipAddress: req.ip
      });

      if (!updated) {
        return res.status(404).json({ error: 'Staff member not found' });
      }

      res.json(updated);
    } catch (err) {
      if (err.code === '23505') {
        return res.status(409).json({ error: 'A staff account with this email already exists' });
      }
      console.error('Update staff error:', err);
      res.status(500).json({ error: 'Internal server error updating staff member' });
    }
  }

  async suspendStaff(req, res) {
    const { action } = req.body;
    if (req.params.id === req.user.userId) {
      return res.status(400).json({ error: 'You cannot suspend your own account' });
    }

    try {
      const updated = await staffService.suspendStaff({
        tenantId: req.tenantId,
        user: req.user,
        id: req.params.id,
        action,
        ipAddress: req.ip
      });

      if (!updated) {
        return res.status(404).json({ error: 'Staff member not found' });
      }

      res.json(updated);
    } catch (err) {
      console.error('Suspend staff error:', err);
      res.status(500).json({ error: 'Internal server error changing staff status' });
    }
  }

  async deactivateStaff(req, res) {
    if (req.params.id === req.user.userId) {
      return res.status(400).json({ error: 'You cannot deactivate your own account' });
    }

    if (!UUID_REGEX.test(req.params.id)) {
      return res.status(404).json({ error: 'Staff member not found' });
    }

    try {
      const deactivated = await staffService.deactivateStaff({
        tenantId: req.tenantId,
        user: req.user,
        id: req.params.id,
        ipAddress: req.ip
      });

      if (!deactivated) {
        return res.status(404).json({ error: 'Staff member not found' });
      }

      res.json(deactivated);
    } catch (err) {
      console.error('Deactivate staff error:', err);
      res.status(500).json({ error: 'Internal server error deactivating staff' });
    }
  }
}

module.exports = new StaffController();
