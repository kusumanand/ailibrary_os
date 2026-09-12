const reservationsService = require('./reservations.service');
const { ROLE_PERMISSIONS, normalizeRole } = require('../../middleware/rbac');

function userHasPermission(req, permission) {
  const role = normalizeRole(req.user ? req.user.role : 'guest');
  const granted = ROLE_PERMISSIONS[role] || new Set();
  return granted.has(permission);
}

/**
 * Reservations Controller
 * Single Responsibility: HTTP request handling and response formatting for reservations endpoints.
 */
class ReservationsController {
  async createReservation(req, res) {
    const { bookId, memberId, pickupBranchId, copyId } = req.body;
    const isSelfService = req.user.role === 'member';
    const requiredPermission = isSelfService ? 'BOOK_RESERVE' : 'RESERVATION_MANAGE';

    if (!userHasPermission(req, requiredPermission)) {
      return res.status(403).json({ error: `Missing required permission: ${requiredPermission}` });
    }
    if (!bookId) {
      return res.status(400).json({ error: 'bookId is required' });
    }

    const targetMemberId = isSelfService ? req.user.userId : memberId;
    if (!targetMemberId) {
      return res.status(400).json({ error: 'memberId is required when reserving on behalf of a member' });
    }

    try {
      const result = await reservationsService.createReservation(
        req.tenantId,
        req.user.userId,
        { bookId, memberId: targetMemberId, pickupBranchId: pickupBranchId || req.branchId || null, copyId: copyId || null },
        req.ip
      );

      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.status(201).json(result.data);
    } catch (err) {
      console.error('Create reservation error:', err);
      res.status(500).json({ error: 'Internal server error while creating reservation' });
    }
  }

  async listReservations(req, res) {
    const isSelfService = req.user.role === 'member';
    if (!isSelfService && !userHasPermission(req, 'RESERVATION_VIEW')) {
      return res.status(403).json({ error: 'Missing required permission: RESERVATION_VIEW' });
    }

    try {
      const memberId = isSelfService ? req.user.userId : null;
      const rawBranch = req.query.branchId || req.branchId || null;
      const branchId = (rawBranch && rawBranch !== 'all') ? rawBranch : null;
      const reservations = await reservationsService.listReservations(req.tenantId, memberId, branchId);
      res.json(reservations);
    } catch (err) {
      console.error('List reservations error:', err);
      res.status(500).json({ error: 'Internal server error while listing reservations' });
    }
  }

  async updateReservation(req, res) {
    const { action } = req.body;
    if (!['fulfill', 'cancel'].includes(action)) {
      return res.status(400).json({ error: "action must be 'fulfill' or 'cancel'" });
    }

    const isSelfService = req.user.role === 'member';
    if (action === 'fulfill' && !userHasPermission(req, 'RESERVATION_MANAGE')) {
      return res.status(403).json({ error: 'Missing required permission: RESERVATION_MANAGE' });
    }

    try {
      const result = await reservationsService.updateReservation(
        req.params.id,
        req.tenantId,
        req.user.userId,
        req.user.role,
        action,
        req.ip
      );

      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.json(result.data);
    } catch (err) {
      console.error('Update reservation error:', err);
      res.status(500).json({ error: 'Internal server error while updating reservation' });
    }
  }

  async cancelReservation(req, res) {
    try {
      const result = await reservationsService.updateReservation(
        req.params.id,
        req.tenantId,
        req.user.userId,
        req.user.role,
        'cancel',
        req.ip
      );

      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.json(result.data || { success: true, message: 'Reservation cancelled successfully' });
    } catch (err) {
      console.error('Cancel reservation error:', err);
      res.status(500).json({ error: 'Internal server error while cancelling reservation' });
    }
  }

  async approveReservation(req, res) {
    if (!userHasPermission(req, 'RESERVATION_MANAGE') && !userHasPermission(req, 'RESERVATION_APPROVE')) {
      return res.status(403).json({ error: 'Missing required permission: RESERVATION_MANAGE' });
    }

    try {
      const result = await reservationsService.approveReservation(req.params.id, req.tenantId, req.user.userId, req.ip);
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.json(result.data);
    } catch (err) {
      console.error('Approve reservation error:', err);
      res.status(500).json({ error: 'Internal server error approving reservation' });
    }
  }

  async rejectReservation(req, res) {
    if (!userHasPermission(req, 'RESERVATION_MANAGE') && !userHasPermission(req, 'RESERVATION_APPROVE')) {
      return res.status(403).json({ error: 'Missing required permission: RESERVATION_MANAGE' });
    }

    try {
      const result = await reservationsService.rejectReservation(req.params.id, req.tenantId, req.user.userId, req.ip);
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.json(result.data);
    } catch (err) {
      console.error('Reject reservation error:', err);
      res.status(500).json({ error: 'Internal server error rejecting reservation' });
    }
  }

  async readyReservation(req, res) {
    if (!userHasPermission(req, 'RESERVATION_MANAGE') && !userHasPermission(req, 'RESERVATION_UPDATE')) {
      return res.status(403).json({ error: 'Missing required permission: RESERVATION_MANAGE' });
    }

    try {
      const result = await reservationsService.markReady(req.params.id, req.tenantId, req.user.userId, req.ip);
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.json(result.data);
    } catch (err) {
      console.error('Ready reservation error:', err);
      res.status(500).json({ error: 'Internal server error marking reservation ready' });
    }
  }

  async fulfillReservation(req, res) {
    if (!userHasPermission(req, 'RESERVATION_MANAGE') && !userHasPermission(req, 'RESERVATION_UPDATE')) {
      return res.status(403).json({ error: 'Missing required permission: RESERVATION_MANAGE' });
    }

    try {
      const result = await reservationsService.fulfillReservation(req.params.id, req.tenantId, req.user.userId, req.ip);
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.json(result.data);
    } catch (err) {
      console.error('Fulfill reservation error:', err);
      res.status(500).json({ error: 'Internal server error fulfilling reservation' });
    }
  }

  async notifyReservation(req, res) {
    if (!userHasPermission(req, 'RESERVATION_MANAGE')) {
      return res.status(403).json({ error: 'Missing required permission: RESERVATION_MANAGE' });
    }

    try {
      const result = await reservationsService.notifyReservation(req.params.id, req.tenantId, req.user.userId, req.ip);
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.json(result.data);
    } catch (err) {
      console.error('Notify reservation error:', err);
      res.status(500).json({ error: 'Internal server error sending reservation notification' });
    }
  }
}

module.exports = new ReservationsController();
