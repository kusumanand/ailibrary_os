const express = require('express');
const pool = require('../../db/pool');
const { authenticate, requireTenant, requirePermission } = require('../../middleware/rbac');

const guestEnquiriesRouter = express.Router();
guestEnquiriesRouter.use(authenticate, requireTenant);

guestEnquiriesRouter.get(['/', '/all'], requirePermission('GUEST_ENQUIRY_VIEW', 'GUEST_MANAGE'), async (req, res, next) => {
  try {
    const tenantId = req.tenantId;
    const result = await pool.query(
      `SELECT e.*, u.full_name AS assigned_staff_name
       FROM guest_enquiries e
       LEFT JOIN users u ON e.assigned_to = u.id
       WHERE e.tenant_id = $1
       ORDER BY e.created_at DESC LIMIT 100`,
      [tenantId]
    );
    res.json({ enquiries: result.rows });
  } catch (err) {
    next(err);
  }
});

guestEnquiriesRouter.post(['/', '/create'], async (req, res, next) => {
  try {
    const tenantId = req.tenantId;
    const { guestId, guestName, guestEmail, guestPhone, category, subject, message, priority } = req.body;

    if (!subject || !message) {
      return res.status(400).json({ error: 'Subject and message are required.' });
    }

    const result = await pool.query(
      `INSERT INTO guest_enquiries (
        tenant_id, guest_id, guest_name, guest_email, guest_phone, category, subject, message, priority, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'new')
      RETURNING *`,
      [tenantId, guestId || null, guestName || null, guestEmail || null, guestPhone || null, category || 'general', subject, message, priority || 'normal']
    );

    res.status(201).json({ message: 'Enquiry created successfully.', enquiry: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

guestEnquiriesRouter.patch('/:id', requirePermission('GUEST_ENQUIRY_MANAGE', 'GUEST_MANAGE'), async (req, res, next) => {
  try {
    const tenantId = req.tenantId;
    const { id } = req.params;
    const { response, status, assignedTo } = req.body;

    const result = await pool.query(
      `UPDATE guest_enquiries
       SET response = COALESCE($1, response),
           status = COALESCE($2, status),
           assigned_to = COALESCE($3, assigned_to),
           resolved_at = CASE WHEN $2 IN ('resolved', 'closed') THEN NOW() ELSE resolved_at END,
           updated_at = NOW()
       WHERE id = $4 AND tenant_id = $5
       RETURNING *`,
      [response, status, assignedTo, id, tenantId]
    );

    if (!result.rows.length) return res.status(404).json({ error: 'Enquiry not found.' });

    res.json({ message: 'Enquiry updated successfully.', enquiry: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

module.exports = guestEnquiriesRouter;
