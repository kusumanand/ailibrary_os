const express = require('express');
const pool = require('../../db/pool');
const { authenticate, requireTenant, requirePermission } = require('../../middleware/rbac');

const guestRequestsRouter = express.Router();
guestRequestsRouter.use(authenticate, requireTenant);

guestRequestsRouter.get(['/', '/all'], requirePermission('GUEST_REQUEST_VIEW', 'GUEST_MANAGE'), async (req, res, next) => {
  try {
    const tenantId = req.tenantId;
    const result = await pool.query(
      `SELECT r.*, u.full_name AS staff_handler_name
       FROM guest_requests r
       LEFT JOIN users u ON r.handled_by = u.id
       WHERE r.tenant_id = $1
       ORDER BY r.created_at DESC LIMIT 100`,
      [tenantId]
    );
    res.json({ requests: result.rows });
  } catch (err) {
    next(err);
  }
});

guestRequestsRouter.post(['/', '/create'], async (req, res, next) => {
  try {
    const tenantId = req.tenantId;
    const { guestId, guestName, guestEmail, requestType, subject, details, priority } = req.body;

    const result = await pool.query(
      `INSERT INTO guest_requests (
        tenant_id, guest_id, guest_name, guest_email, request_type, subject, details, priority, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'new')
      RETURNING *`,
      [tenantId, guestId || null, guestName || null, guestEmail || null, requestType || 'general', subject || 'Guest Inquiry', details || '', priority || 'normal']
    );

    res.status(201).json({ message: 'Request submitted successfully', request: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

guestRequestsRouter.put('/:id', requirePermission('GUEST_REQUEST_MANAGE', 'GUEST_MANAGE'), async (req, res, next) => {
  try {
    const tenantId = req.tenantId;
    const { id } = req.params;
    const { status, responseNotes } = req.body;
    const isResolved = ['approved', 'completed', 'resolved'].includes(status);

    const result = await pool.query(
      `UPDATE guest_requests
       SET status = $1, response_notes = $2, handled_by = $3, resolved_at = (CASE WHEN $4::boolean THEN NOW() ELSE resolved_at END), updated_at = NOW()
       WHERE id = $5 AND tenant_id = $6
       RETURNING *`,
      [status, responseNotes || null, req.user.userId, isResolved, id, tenantId]
    );

    if (!result.rows.length) return res.status(404).json({ error: 'Guest request not found.' });

    res.json({ message: `Request status updated to ${status}.`, request: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

module.exports = guestRequestsRouter;
