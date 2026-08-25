const express = require('express');
const pool = require('../db/pool');
const { authenticate, requireTenant, requirePermission, requireFeature } = require('../middleware/rbac');
const { logAction } = require('../utils/audit');

const router = express.Router();

router.use(authenticate, requireTenant);

// GET /api/notifications — list all notification logs for the tenant
router.get('/', requirePermission('REPORT_VIEW'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT nl.id, u.full_name AS "user", nl.channel, nl.subject AS "type",
              nl.sent_at AS "sentAt", nl.status
       FROM notification_logs nl
       JOIN users u ON u.id = nl.user_id
       WHERE nl.tenant_id = $1
       ORDER BY nl.sent_at DESC
       LIMIT 100`,
      [req.tenantId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('List notifications error:', err);
    res.status(500).json({ error: 'Internal server error while listing notifications' });
  }
});

// POST /api/notifications — send a single manual notification
router.post('/', requirePermission('REPORT_VIEW'), requireFeature('EMAIL_NOTIFICATIONS'), async (req, res) => {
  const { memberId, channel, message } = req.body;

  if (!memberId || !channel || !message) {
    return res.status(400).json({ error: 'memberId, channel, and message are required' });
  }
  if (!['email', 'sms', 'whatsapp', 'push'].includes(channel) || message.length > 5000) {
    return res.status(400).json({ error: 'Invalid notification channel or message length' });
  }

  try {
    const member = await pool.query('SELECT id FROM users WHERE id = $1 AND tenant_id = $2 AND role = $3', [memberId, req.tenantId, 'member']);
    if (!member.rows.length) return res.status(404).json({ error: 'Member not found' });
    const result = await pool.query(
      `INSERT INTO notification_logs (tenant_id, user_id, channel, subject, message, status)
       VALUES ($1, $2, $3, $4, $5, 'sent')
       RETURNING id, sent_at AS "sentAt", status`,
      [req.tenantId, memberId, channel, 'Manual Alert', message]
    );

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'NOTIFICATION_SEND',
      resourceType: 'notification_logs',
      resourceId: result.rows[0].id,
      details: { channel, memberId },
      ipAddress: req.ip
    });

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Send notification error:', err);
    res.status(500).json({ error: 'Internal server error while sending notification' });
  }
});

// POST /api/notifications/batch-overdue — auto-generate reminders for every
// currently overdue circulation record in this tenant
router.post('/batch-overdue', requirePermission('REPORT_VIEW'), requireFeature('EMAIL_NOTIFICATIONS'), async (req, res) => {
  try {
    const overdueResult = await pool.query(
      `SELECT cr.member_id, b.title AS book_title
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       WHERE cr.tenant_id = $1 AND cr.status = 'issued' AND cr.due_date < CURRENT_DATE`,
      [req.tenantId]
    );

    if (overdueResult.rows.length === 0) {
      return res.json({ created: [] });
    }

    const created = [];
    for (const row of overdueResult.rows) {
      const insertResult = await pool.query(
        `INSERT INTO notification_logs (tenant_id, user_id, channel, subject, message, status)
         VALUES ($1, $2, 'whatsapp', 'Auto Overdue Reminder', $3, 'sent')
         RETURNING id, sent_at AS "sentAt", status`,
        [req.tenantId, row.member_id, `Reminder: "${row.book_title}" is overdue. Please return it soon.`]
      );
      created.push(insertResult.rows[0]);
    }

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'NOTIFICATION_BATCH_OVERDUE',
      resourceType: 'notification_logs',
      details: { count: created.length },
      ipAddress: req.ip
    });

    res.status(201).json({ created });
  } catch (err) {
    console.error('Batch overdue notification error:', err);
    res.status(500).json({ error: 'Internal server error while running overdue batch' });
  }
});

module.exports = router;
