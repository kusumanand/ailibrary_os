const express = require('express');
const pool = require('../../db/pool');
const { authenticate, requireTenant, requirePermission } = require('../../middleware/rbac');

const guestVisitsRouter = express.Router();
guestVisitsRouter.use(authenticate, requireTenant);

guestVisitsRouter.get(['/', '/all'], requirePermission('GUEST_VISIT_VIEW', 'GUEST_MANAGE'), async (req, res, next) => {
  try {
    const tenantId = req.tenantId;
    const result = await pool.query(
      `SELECT v.*, g.full_name AS guest_name, g.guest_code, u.full_name AS host_staff_name
       FROM guest_visits v
       JOIN guest_visitors g ON v.guest_id = g.id
       LEFT JOIN users u ON v.host_staff_id = u.id
       WHERE v.tenant_id = $1
       ORDER BY v.check_in_time DESC LIMIT 100`,
      [tenantId]
    );
    res.json({ visits: result.rows });
  } catch (err) {
    next(err);
  }
});

guestVisitsRouter.post(['/', '/check-in'], requirePermission('GUEST_VISIT_CREATE', 'GUEST_MANAGE'), async (req, res, next) => {
  try {
    const tenantId = req.tenantId;
    const { guestId, purpose, notes } = req.body;

    const result = await pool.query(
      `INSERT INTO guest_visits (tenant_id, guest_id, check_in_time, purpose, host_staff_id, notes, status)
       VALUES ($1, $2, NOW(), $3, $4, $5, 'checked_in')
       RETURNING *`,
      [tenantId, guestId, purpose || 'Library Access', req.user.userId, notes || null]
    );

    res.status(201).json({ message: 'Visit logged', visit: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

guestVisitsRouter.patch(['/:id/check-out', '/:id'], requirePermission('GUEST_VISIT_UPDATE', 'GUEST_MANAGE'), async (req, res, next) => {
  try {
    const tenantId = req.tenantId;
    const { id } = req.params;

    const result = await pool.query(
      `UPDATE guest_visits 
       SET check_out_time = NOW(), status = 'checked_out', updated_at = NOW() 
       WHERE id = $1 AND tenant_id = $2
       RETURNING *`,
      [id, tenantId]
    );

    if (!result.rows.length) return res.status(404).json({ error: 'Visit record not found' });
    res.json({ message: 'Checked out', visit: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

module.exports = guestVisitsRouter;
