const express = require('express');
const pool = require('../db/pool');
const { authenticate, requireTenant, ROLE_PERMISSIONS, normalizeRole } = require('../middleware/rbac');
const { logAction } = require('../utils/audit');

const router = express.Router();

router.use(authenticate, requireTenant);

function userHasPermission(req, permission) {
  const role = normalizeRole(req.user ? req.user.role : 'guest');
  const granted = ROLE_PERMISSIONS[role] || new Set();
  return granted.has(permission);
}

// POST /api/reservations — reserve a book.
// Members reserve for themselves (BOOK_RESERVE); staff can reserve on
// behalf of a member by passing memberId (RESERVATION_MANAGE).
router.post('/', async (req, res) => {
  const { bookId, memberId } = req.body;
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
    const bookCheck = await pool.query('SELECT id FROM books WHERE id = $1 AND tenant_id = $2 AND is_active = true', [bookId, req.tenantId]);
    if (bookCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }

    const availabilityCheck = await pool.query(
      `SELECT COUNT(*) AS available FROM book_copies WHERE book_id = $1 AND tenant_id = $2 AND status = 'available'`,
      [bookId, req.tenantId]
    );
    if (parseInt(availabilityCheck.rows[0].available) > 0) {
      return res.status(409).json({ error: 'This book currently has available copies — issue it directly instead of reserving.' });
    }

    const dupeCheck = await pool.query(
      `SELECT id FROM reservations WHERE book_id = $1 AND member_id = $2 AND tenant_id = $3 AND status = 'pending'`,
      [bookId, targetMemberId, req.tenantId]
    );
    if (dupeCheck.rows.length > 0) {
      return res.status(409).json({ error: 'A pending reservation for this book already exists for this member' });
    }

    const result = await pool.query(
      `INSERT INTO reservations (tenant_id, book_id, member_id, status)
       VALUES ($1, $2, $3, 'pending')
       RETURNING id, book_id AS "bookId", member_id AS "memberId", status, created_at AS "createdAt"`,
      [req.tenantId, bookId, targetMemberId]
    );

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'RESERVATION_CREATE',
      resourceType: 'reservations',
      resourceId: result.rows[0].id,
      details: { bookId, memberId: targetMemberId },
      ipAddress: req.ip
    });

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Create reservation error:', err);
    res.status(500).json({ error: 'Internal server error while creating reservation' });
  }
});

// GET /api/reservations — list reservations.
// Staff (RESERVATION_VIEW) see all tenant reservations; members see only their own.
router.get('/', async (req, res) => {
  const isSelfService = req.user.role === 'member';

  if (!isSelfService && !userHasPermission(req, 'RESERVATION_VIEW')) {
    return res.status(403).json({ error: 'Missing required permission: RESERVATION_VIEW' });
  }

  try {
    const params = [req.tenantId];
    let memberFilter = '';
    if (isSelfService) {
      params.push(req.user.userId);
      memberFilter = 'AND r.member_id = $2';
    }

    const result = await pool.query(
      `SELECT r.id, r.status, r.created_at AS "createdAt", r.fulfilled_at AS "fulfilledAt",
              b.id AS "bookId", b.title AS "bookTitle", b.author AS "bookAuthor",
              u.id AS "memberId", u.full_name AS "memberName"
       FROM reservations r
       JOIN books b ON b.id = r.book_id
       JOIN users u ON u.id = r.member_id
       WHERE r.tenant_id = $1 ${memberFilter}
       ORDER BY r.created_at DESC`,
      params
    );
    res.json(result.rows);
  } catch (err) {
    console.error('List reservations error:', err);
    res.status(500).json({ error: 'Internal server error while listing reservations' });
  }
});

// PATCH /api/reservations/:id — fulfill or cancel a reservation.
// Members may cancel their own pending reservation; only staff can fulfill one.
router.patch('/:id', async (req, res) => {
  const { action } = req.body; // 'fulfill' | 'cancel'
  if (!['fulfill', 'cancel'].includes(action)) {
    return res.status(400).json({ error: "action must be 'fulfill' or 'cancel'" });
  }

  const isSelfService = req.user.role === 'member';
  if (action === 'fulfill' && !userHasPermission(req, 'RESERVATION_MANAGE')) {
    return res.status(403).json({ error: 'Missing required permission: RESERVATION_MANAGE' });
  }

  try {
    const existing = await pool.query(
      'SELECT id, member_id, status FROM reservations WHERE id = $1 AND tenant_id = $2',
      [req.params.id, req.tenantId]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Reservation not found' });
    }
    if (existing.rows[0].status !== 'pending') {
      return res.status(409).json({ error: `Reservation is already ${existing.rows[0].status}` });
    }
    if (isSelfService && action === 'cancel' && existing.rows[0].member_id !== req.user.userId) {
      return res.status(403).json({ error: 'You can only cancel your own reservations' });
    }
    if (isSelfService && action === 'fulfill') {
      return res.status(403).json({ error: 'Missing required permission: RESERVATION_MANAGE' });
    }

    const newStatus = action === 'fulfill' ? 'fulfilled' : 'cancelled';
    const result = await pool.query(
      `UPDATE reservations
       SET status = $1, fulfilled_at = CASE WHEN $1 = 'fulfilled' THEN CURRENT_TIMESTAMP ELSE fulfilled_at END
       WHERE id = $2 AND tenant_id = $3
       RETURNING id, status, fulfilled_at AS "fulfilledAt"`,
      [newStatus, req.params.id, req.tenantId]
    );

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: action === 'fulfill' ? 'RESERVATION_FULFILL' : 'RESERVATION_CANCEL',
      resourceType: 'reservations',
      resourceId: req.params.id,
      details: {},
      ipAddress: req.ip
    });

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Update reservation error:', err);
    res.status(500).json({ error: 'Internal server error while updating reservation' });
  }
});

module.exports = router;
