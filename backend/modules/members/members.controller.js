const membersService = require('./members.service');
const {
  memberCreateSchema,
  memberUpdateSchema,
  walletDepositSchema
} = require('./members.validators');

/**
 * Members Controller
 * Single Responsibility: Request extraction, validation checks, status codes & serialization.
 */
class MembersController {
  async getDashboard(req, res) {
    try {
      const rawBranch = req.query.branchId || req.branchId || null;
      const branchId = (rawBranch && rawBranch !== 'all' && rawBranch !== 'undefined') ? rawBranch : null;
      const stats = await membersService.getDashboardMetrics(req.tenantId, branchId);
      res.json(stats);
    } catch (err) {
      console.error('Member dashboard error:', err);
      res.status(500).json({ error: 'Internal server error fetching member dashboard statistics' });
    }
  }

  async getMyProfile(req, res) {
    try {
      const profile = await membersService.getMyProfile(req.tenantId, req.user.userId);
      if (!profile) return res.status(404).json({ error: 'Profile not found' });
      res.json(profile);
    } catch (err) {
      console.error('Get my profile error:', err);
      res.status(500).json({ error: 'Internal server error while fetching profile' });
    }
  }

  async updateMyProfile(req, res) {
    try {
      const updated = await membersService.updateMyProfile({
        tenantId: req.tenantId,
        userId: req.user.userId,
        data: req.body,
        ipAddress: req.ip
      });
      if (!updated) return res.status(404).json({ error: 'Profile not found' });
      res.json({ success: true, message: 'Profile details updated successfully', profile: updated });
    } catch (err) {
      console.error('Update my profile error:', err);
      res.status(500).json({ error: 'Internal server error while updating profile' });
    }
  }

  async exportCsv(req, res) {
    const rawBranch = req.query.branchId || req.branchId || null;
    const branchId = (rawBranch && rawBranch !== 'all' && rawBranch !== 'undefined') ? rawBranch : null;
    try {
      const csvContent = await membersService.exportMembersCsv(req.tenantId, branchId);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="members_directory.csv"');
      res.send(csvContent);
    } catch (err) {
      console.error('Export members error:', err);
      res.status(500).json({ error: 'Internal server error exporting member dataset' });
    }
  }

  async listMembers(req, res) {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const search = (req.query.search || req.query.q || '').trim();
    const statusFilter = (req.query.status || '').trim();
    const planFilter = (req.query.planId || '').trim();
    const rawBranch = req.query.branchId || req.branchId || '';
    const branchFilter = (rawBranch && rawBranch !== 'all' && rawBranch !== 'undefined') ? rawBranch.trim() : '';

    try {
      const result = await membersService.listMembers(req.tenantId, {
        search,
        statusFilter,
        planFilter,
        branchFilter,
        page,
        limit
      });
      res.json(result);
    } catch (err) {
      console.error('List members error:', err);
      res.status(500).json({ error: 'Internal server error listing member directory' });
    }
  }

  async getMemberDetail(req, res) {
    try {
      const member = await membersService.getMemberDetail(req.tenantId, req.params.id);
      if (!member) return res.status(404).json({ error: 'Member profile not found' });
      res.json(member);
    } catch (err) {
      console.error('Get member error:', err);
      res.status(500).json({ error: 'Internal server error fetching member details' });
    }
  }

  async registerMember(req, res) {
    const parsed = memberCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      const errorMsg = Object.entries(fieldErrors)
        .map(([f, msgs]) => `${f}: ${msgs.join(', ')}`)
        .join('; ') || 'Invalid input';
      return res.status(400).json({
        error: errorMsg,
        details: fieldErrors
      });
    }

    try {
      const memberData = {
        ...parsed.data,
        name: (parsed.data.name || parsed.data.fullName || '').trim()
      };
      if (!memberData.branchId && req.branchId) {
        memberData.branchId = req.branchId;
      }

      const created = await membersService.registerMember({
        tenantId: req.tenantId,
        userId: req.user.userId,
        data: memberData,
        ipAddress: req.ip
      });
      res.status(201).json(created);
    } catch (err) {
      if (err.code === '23505') {
        return res.status(409).json({ error: 'A member with this email or card barcode already exists' });
      }
      console.error('Create member error:', err);
      res.status(500).json({ error: 'Internal server error creating member record' });
    }
  }

  async updateMember(req, res) {
    const parsed = memberUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      const errorMsg = Object.entries(fieldErrors)
        .map(([f, msgs]) => `${f}: ${msgs.join(', ')}`)
        .join('; ') || 'Invalid input';
      return res.status(400).json({
        error: errorMsg,
        details: fieldErrors
      });
    }

    try {
      const updateData = {
        ...parsed.data,
        name: parsed.data.name || parsed.data.fullName
      };
      const updated = await membersService.updateMember({
        tenantId: req.tenantId,
        userId: req.user.userId,
        memberId: req.params.id,
        data: updateData,
        ipAddress: req.ip
      });

      if (!updated) return res.status(404).json({ error: 'Member profile not found' });
      res.json(updated);
    } catch (err) {
      if (err.code === '23505') {
        return res.status(409).json({ error: 'A member with this email already exists' });
      }
      console.error('Update member error:', err);
      res.status(500).json({ error: 'Internal server error updating member profile' });
    }
  }

  async renewMembership(req, res) {
    const { months, newExpiryDate } = req.body;
    try {
      const member = await membersService.renewMembership({
        tenantId: req.tenantId,
        userId: req.user.userId,
        memberId: req.params.id,
        months,
        newExpiryDate,
        ipAddress: req.ip
      });

      if (!member) return res.status(404).json({ error: 'Member not found' });
      res.json({ message: 'Membership renewed successfully', member });
    } catch (err) {
      console.error('Renew member error:', err);
      res.status(500).json({ error: 'Internal server error renewing membership' });
    }
  }

  async suspendMember(req, res) {
    const { action, reason } = req.body;
    if (!['suspend', 'activate', 'block'].includes(action)) {
      return res.status(400).json({ error: 'Action must be one of: suspend, activate, block' });
    }

    try {
      const result = await membersService.suspendMember({
        tenantId: req.tenantId,
        userId: req.user.userId,
        memberId: req.params.id,
        action,
        reason,
        ipAddress: req.ip
      });

      if (!result) return res.status(404).json({ error: 'Member not found' });
      res.json(result);
    } catch (err) {
      console.error('Suspend member error:', err);
      res.status(500).json({ error: 'Internal server error changing member status' });
    }
  }

  async activateMember(req, res) {
    return this.suspendMember({ ...req, body: { action: 'activate' } }, res);
  }

  async replaceCard(req, res) {
    const { reason } = req.body;
    try {
      const replaced = await membersService.replaceCard({
        tenantId: req.tenantId,
        userId: req.user.userId,
        memberId: req.params.id,
        reason,
        ipAddress: req.ip
      });

      if (!replaced) return res.status(404).json({ error: 'Member not found' });
      res.json(replaced);
    } catch (err) {
      console.error('Card replace error:', err);
      res.status(500).json({ error: 'Internal server error replacing library card' });
    }
  }

  async addNote(req, res) {
    const { note } = req.body;
    if (!note || !note.trim()) {
      return res.status(400).json({ error: 'Note text cannot be empty' });
    }

    try {
      const result = await membersService.addNote({
        tenantId: req.tenantId,
        userId: req.user.userId,
        memberId: req.params.id,
        note: note.trim()
      });
      res.status(201).json(result);
    } catch (err) {
      console.error('Add note error:', err);
      res.status(500).json({ error: 'Internal server error adding member note' });
    }
  }

  async deactivateMember(req, res) {
    try {
      const result = await membersService.deactivateMember({
        tenantId: req.tenantId,
        memberId: req.params.id
      });

      if (result.error === 'ACTIVE_LOANS_EXIST') {
        return res.status(409).json({ error: 'Cannot deactivate a member with active loans. Ensure all books are returned first.' });
      }
      if (result.error === 'NOT_FOUND') {
        return res.status(404).json({ error: 'Member not found' });
      }

      res.json(result.data);
    } catch (err) {
      console.error('Deactivate member error:', err);
      res.status(500).json({ error: 'Internal server error deactivating member' });
    }
  }

  async topupWallet(req, res) {
    const { amount } = req.body;
    const parsed = walletDepositSchema.safeParse({ amount });
    if (!parsed.success) {
      return res.status(400).json({ error: 'Valid positive deposit amount is required' });
    }

    try {
      const result = await membersService.topupWallet({
        tenantId: req.tenantId,
        userId: req.user.userId,
        memberId: req.params.id,
        amount: parsed.data.amount,
        ipAddress: req.ip
      });

      if (result.error === 'NOT_FOUND') return res.status(404).json({ error: 'Member not found' });
      res.json(result.data);
    } catch (err) {
      console.error('Wallet top-up error:', err);
      res.status(500).json({ error: 'Internal server error processing wallet top-up' });
    }
  }

  async bulkImport(req, res) {
    const { members } = req.body;
    if (!members || !Array.isArray(members) || members.length === 0) {
      return res.status(400).json({ error: 'An array of member objects is required for bulk import' });
    }

    try {
      const result = await membersService.bulkImportMembers({
        tenantId: req.tenantId,
        members
      });
      res.json(result);
    } catch (err) {
      console.error('Bulk import error:', err);
      res.status(500).json({ error: 'Internal server error during bulk import' });
    }
  }

  async sendMemberCommunication(req, res) {
    const { channel, subject, message, type, priority } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message content is required' });
    }

    try {
      const result = await membersService.sendMemberCommunication({
        tenantId: req.tenantId,
        userId: req.user.userId,
        memberId: req.params.id,
        channel: channel || 'email',
        subject: subject?.trim(),
        message: message.trim(),
        type,
        priority,
        ipAddress: req.ip
      });

      if (result.error === 'MEMBER_NOT_FOUND') {
        return res.status(404).json({ error: 'Member not found' });
      }

      res.status(200).json(result);
    } catch (err) {
      console.error('Send member communication error:', err);
      res.status(500).json({ error: 'Internal server error dispatching member communication' });
    }
  }

  async sendBroadcastCommunication(req, res) {
    const { targetGroup, planId, branchId, channel, subject, message } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message content is required' });
    }

    try {
      const result = await membersService.sendBroadcastCommunication({
        tenantId: req.tenantId,
        userId: req.user.userId,
        targetGroup: targetGroup || 'all',
        planId: planId || null,
        branchId: branchId || null,
        channel: channel || 'email',
        subject: subject?.trim(),
        message: message.trim(),
        ipAddress: req.ip
      });

      res.status(200).json(result);
    } catch (err) {
      console.error('Send broadcast communication error:', err);
      res.status(500).json({ error: 'Internal server error dispatching broadcast communication' });
    }
  }

  async getMemberCommunications(req, res) {
    try {
      const history = await membersService.getMemberCommunications(req.tenantId, req.params.id || null);
      res.json(history);
    } catch (err) {
      console.error('Get member communications error:', err);
      res.status(500).json({ error: 'Internal server error fetching communication logs' });
    }
  }
}

module.exports = new MembersController();

