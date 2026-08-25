const express = require('express');
const pool = require('../db/pool');
const { authenticate, requireTenant, requirePermission, requireFeature } = require('../middleware/rbac');
const { logAction } = require('../utils/audit');

const router = express.Router();

router.use(authenticate, requireTenant);

function calculateSmartDueDate(borrowDays, holidayAware) {
  const date = new Date();
  date.setDate(date.getDate() + borrowDays);
  if (holidayAware && date.getDay() === 0) {
    date.setDate(date.getDate() + 1);
  }
  return date.toISOString().split('T')[0];
}

// GET /api/circulation — list all circulation records
router.get('/', requirePermission('CIRCULATION_VIEW'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         cr.id, b.title AS "bookTitle", bc.barcode, u.full_name AS "memberName",
         cr.member_id AS "memberId", cr.issued_at::date AS "issueDate",
         cr.due_date AS "dueDate", cr.returned_at::date AS "returnDate",
         COALESCE(mp.fine_per_day, 2.00) AS "dailyFineRate",
         CASE
           WHEN cr.status = 'returned' THEN GREATEST(cr.fine_amount - cr.fine_paid, 0)
           WHEN cr.due_date < CURRENT_DATE THEN (CURRENT_DATE - cr.due_date) * COALESCE(mp.fine_per_day, 2.00)
           ELSE 0
         END AS "accruedFine",
         CASE
           WHEN cr.status = 'issued' AND cr.due_date < CURRENT_DATE THEN 'overdue'
           ELSE cr.status
         END AS status
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       JOIN users u ON u.id = cr.member_id
       LEFT JOIN membership_plans mp ON mp.id = u.membership_plan_id
       WHERE cr.tenant_id = $1
       ORDER BY cr.issued_at DESC`,
      [req.tenantId]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('List circulation error:', err);
    res.status(500).json({ error: 'Internal server error while listing circulation records' });
  }
});

// POST /api/circulation/issue — issue a book copy
router.post('/issue', requirePermission('BOOK_ISSUE'), requireFeature('CIRCULATION'), async (req, res) => {
  const { barcode, memberId, borrowDays, holidayAware } = req.body;

  if (!barcode || !memberId) {
    return res.status(400).json({ error: 'barcode and memberId are required' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const copyResult = await client.query(
      `SELECT bc.id, bc.branch_id, bc.status
       FROM book_copies bc
       WHERE bc.tenant_id = $1 AND bc.barcode = $2
       FOR UPDATE`,
      [req.tenantId, barcode]
    );

    if (copyResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'No book copy found with that barcode' });
    }

    const copy = copyResult.rows[0];
    if (copy.status !== 'available') {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: `Copy is not available (current status: ${copy.status})` });
    }

    const memberResult = await client.query(
      `SELECT id FROM users WHERE id = $1 AND tenant_id = $2 AND role = 'member'`,
      [memberId, req.tenantId]
    );
    if (memberResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Member not found' });
    }

    const dueDate = calculateSmartDueDate(borrowDays || 14, holidayAware !== false);

    const insertResult = await client.query(
      `INSERT INTO circulation_records (tenant_id, branch_id, copy_id, member_id, issued_by, due_date, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'issued')
       RETURNING id, issued_at::date AS "issueDate", due_date AS "dueDate"`,
      [req.tenantId, copy.branch_id, copy.id, memberId, req.user.userId, dueDate]
    );

    await client.query(
      `UPDATE book_copies SET status = 'issued' WHERE id = $1`,
      [copy.id]
    );
    await client.query(`INSERT INTO circulation_events (tenant_id, circulation_id, actor_id, event_type) VALUES ($1,$2,$3,'issue')`, [req.tenantId, insertResult.rows[0].id, req.user.userId]);

    await client.query('COMMIT');

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'BOOK_ISSUE',
      resourceType: 'circulation_records',
      resourceId: barcode,
      details: { memberId },
      ipAddress: req.ip
    });

    res.status(201).json({ ...insertResult.rows[0], barcode, memberId, status: 'issued' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Issue book error:', err);
    res.status(500).json({ error: 'Internal server error while issuing book' });
  } finally {
    client.release();
  }
});

// POST /api/circulation/:id/return — return a book
router.post('/:id/return', requirePermission('BOOK_RETURN'), requireFeature('CIRCULATION'), async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const recordResult = await client.query(
      `SELECT cr.id, cr.copy_id, cr.due_date, cr.status, u.full_name AS "memberName",
              b.title AS "bookTitle", COALESCE(mp.fine_per_day, 2.00) AS "finePerDay"
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       JOIN users u ON u.id = cr.member_id
       LEFT JOIN membership_plans mp ON mp.id = u.membership_plan_id
       WHERE cr.id = $1 AND cr.tenant_id = $2
       FOR UPDATE OF cr`,
      [req.params.id, req.tenantId]
    );

    if (recordResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Circulation record not found' });
    }

    const record = recordResult.rows[0];
    if (record.status === 'returned') {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'This book has already been returned' });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dueDate = new Date(record.due_date);
    dueDate.setHours(0, 0, 0, 0);
    const daysOverdue = Math.max(0, Math.round((today - dueDate) / 86400000));
    const finalFine = (daysOverdue * parseFloat(record.finePerDay)).toFixed(2);

    const updateResult = await client.query(
      `UPDATE circulation_records
       SET status = 'returned', returned_at = CURRENT_TIMESTAMP, returned_to = $1, fine_amount = $2
       WHERE id = $3
       RETURNING id, returned_at::date AS "returnDate", fine_amount AS "accruedFine"`,
      [req.user.userId, finalFine, record.id]
    );

    await client.query(
      `UPDATE book_copies SET status = 'available' WHERE id = $1`,
      [record.copy_id]
    );
    await client.query(`INSERT INTO circulation_events (tenant_id, circulation_id, actor_id, event_type) VALUES ($1,$2,$3,'return')`, [req.tenantId, record.id, req.user.userId]);

    await client.query('COMMIT');

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'BOOK_RETURN',
      resourceType: 'circulation_records',
      resourceId: record.id,
      details: { fine: finalFine },
      ipAddress: req.ip
    });

    res.json({
      ...updateResult.rows[0],
      bookTitle: record.bookTitle,
      memberName: record.memberName
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Return book error:', err);
    res.status(500).json({ error: 'Internal server error while returning book' });
  } finally {
    client.release();
  }
});

// POST /api/circulation/:id/renew — extend an active loan and persist an event for dashboards.
router.post('/:id/renew', requirePermission('BOOK_RENEW'), requireFeature('CIRCULATION'), async (req, res) => {
  const borrowDays = Math.max(1, Math.min(Number.parseInt(req.body.borrowDays, 10) || 14, 90));
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const found = await client.query(`SELECT id FROM circulation_records WHERE id=$1 AND tenant_id=$2 AND status IN ('issued','overdue') FOR UPDATE`, [req.params.id, req.tenantId]);
    if (!found.rows.length) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Active circulation record not found' }); }
    const updated = await client.query(`UPDATE circulation_records SET due_date = GREATEST(due_date, CURRENT_DATE) + $1::int, status='issued' WHERE id=$2 RETURNING id, due_date AS "dueDate"`, [borrowDays, req.params.id]);
    await client.query(`INSERT INTO circulation_events (tenant_id, circulation_id, actor_id, event_type) VALUES ($1,$2,$3,'renew')`, [req.tenantId, req.params.id, req.user.userId]);
    await client.query('COMMIT');
    await logAction({ tenantId:req.tenantId, userId:req.user.userId, action:'BOOK_RENEW', resourceType:'circulation_records', resourceId:req.params.id, details:{borrowDays}, ipAddress:req.ip });
    res.json(updated.rows[0]);
  } catch (err) { await client.query('ROLLBACK'); console.error('Renew error:',err); res.status(500).json({error:'Internal server error while renewing book'}); } finally { client.release(); }
});

// POST /api/circulation/:id/pay-fine — apply fine payment
router.post('/:id/pay-fine', requirePermission('FINE_COLLECT'), requireFeature('FINE_MANAGEMENT'), async (req, res) => {
  const { amount } = req.body;
  const paymentAmount = parseFloat(amount);

  if (!paymentAmount || paymentAmount <= 0) {
    return res.status(400).json({ error: 'amount must be a positive number' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const recordResult = await client.query(
      `SELECT cr.id, cr.status, cr.due_date, cr.fine_amount, cr.fine_paid,
              COALESCE(mp.fine_per_day, 2.00) AS "finePerDay"
       FROM circulation_records cr
       JOIN users u ON u.id = cr.member_id
       LEFT JOIN membership_plans mp ON mp.id = u.membership_plan_id
       WHERE cr.id = $1 AND cr.tenant_id = $2
       FOR UPDATE OF cr`,
      [req.params.id, req.tenantId]
    );

    if (recordResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Circulation record not found' });
    }

    const record = recordResult.rows[0];

    const currentAccrued = record.status === 'returned'
      ? parseFloat(record.fine_amount)
      : Math.max(0, (new Date().setHours(0,0,0,0) - new Date(record.due_date).setHours(0,0,0,0)) / 86400000) * parseFloat(record.finePerDay);

    const baselineFine = Math.max(parseFloat(record.fine_amount), currentAccrued);
    const newFinePaid = Math.min(baselineFine, parseFloat(record.fine_paid) + paymentAmount);

    const updateResult = await client.query(
      `UPDATE circulation_records
       SET fine_amount = $1, fine_paid = $2
       WHERE id = $3
       RETURNING id, fine_amount AS "totalFine", fine_paid AS "finePaid"`,
      [baselineFine, newFinePaid, record.id]
    );

    const row = updateResult.rows[0];
    await client.query(`INSERT INTO circulation_events (tenant_id, circulation_id, actor_id, event_type) VALUES ($1,$2,$3,'fine_payment')`, [req.tenantId, record.id, req.user.userId]);
    await client.query('COMMIT');
    res.json({
      ...row,
      accruedFine: parseFloat(row.totalFine) - parseFloat(row.finePaid)
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Pay fine error:', err);
    res.status(500).json({ error: 'Internal server error while paying fine' });
  } finally {
    client.release();
  }
});

module.exports = router;
