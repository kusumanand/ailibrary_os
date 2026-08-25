const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const pool = require('../db/pool');
const { authenticate, requireTenant, requirePermission, requireFeature } = require('../middleware/rbac');
const { logAction } = require('../utils/audit');
const { z } = require('zod');

const router = express.Router();
const memberCreateSchema = z.object({
  name: z.string().min(1).max(200),
  email: z.string().email().max(320),
  password: z.string().min(6).max(200),
  membershipPlanId: z.union([
    z.string().min(1),
    z.number().int()
  ]).optional().nullable(),
  expiryDate: z.string().optional().nullable()
});

const memberUpdateSchema = z.object({
  name: z.string().min(1).max(200),
  email: z.string().email().max(320),
  membershipPlanId: z.union([
    z.string().min(1),
    z.number().int()
  ]).optional().nullable(),
  expiryDate: z.string().optional().nullable()
});

const walletDepositSchema = z.object({
  amount: z.coerce.number().positive().finite()
});

router.use(authenticate, requireTenant);

// GET /api/members — list all "member" role users
router.get('/', requirePermission('MEMBER_VIEW'), async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(
    Math.max(parseInt(req.query.limit, 10) || 50, 1),
    200
  );
  const offset = (page - 1) * limit;

  try {
    const result = await pool.query(
      `SELECT
         u.id, u.full_name AS "name", u.email, u.wallet_balance AS "walletBalance",
         u.membership_expiry AS "expiryDate", u.qr_code_id AS "qrCodeId",
         mp.name AS "membershipPlan", mp.max_books_allowed AS "allowedBooks",
         COALESCE(cr.current_borrowed, 0) AS "currentBorrowed"
       FROM users u
       LEFT JOIN membership_plans mp ON mp.id = u.membership_plan_id
       LEFT JOIN (
         SELECT member_id, COUNT(*) AS current_borrowed
         FROM circulation_records
         WHERE status = 'issued'
         GROUP BY member_id
       ) cr ON cr.member_id = u.id
       WHERE u.tenant_id = $1
         AND u.role = 'member'
         AND u.is_active = true
       ORDER BY u.created_at DESC
       LIMIT $2 OFFSET $3`,
      [req.tenantId, limit, offset]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('List members error:', err);
    res.status(500).json({
      error: 'Internal server error while listing members'
    });
  }
});

// GET /api/members/:id — fetch single member details
router.get('/:id', requirePermission('MEMBER_VIEW'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.full_name AS "name", u.email, u.wallet_balance AS "wallet_balance",
              u.wallet_balance AS "walletBalance", u.membership_expiry AS "expiryDate",
              u.qr_code_id AS "qrCodeId", mp.name AS "membershipPlan", mp.max_books_allowed AS "allowedBooks"
       FROM users u
       LEFT JOIN membership_plans mp ON mp.id = u.membership_plan_id
       WHERE u.id = $1 AND u.tenant_id = $2 AND u.role = 'member'`,
      [req.params.id, req.tenantId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Member not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Get member error:', err);
    res.status(500).json({ error: 'Internal server error while fetching member' });
  }
});

// POST /api/members — register a new member
router.post('/', requirePermission('MEMBER_CREATE'), requireFeature('MEMBER_MANAGEMENT'), async (req, res) => {
  const parsed = memberCreateSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      error: 'Invalid input',
      details: parsed.error.flatten().fieldErrors
    });
  }

  const {
    name,
    email,
    password,
    membershipPlanId,
    expiryDate
  } = parsed.data;

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const qrCodeId = 'QR-' + crypto.randomBytes(6).toString('hex').toUpperCase();

    const result = await pool.query(
      `INSERT INTO users (tenant_id, email, password_hash, full_name, role, membership_plan_id, membership_expiry, qr_code_id)
       VALUES ($1, $2, $3, $4, 'member', $5, $6, $7)
       RETURNING id, full_name AS "name", email, wallet_balance AS "walletBalance",
                 membership_expiry AS "expiryDate", qr_code_id AS "qrCodeId"`,
      [req.tenantId, email, passwordHash, name, membershipPlanId || null, expiryDate || null, qrCodeId]
    );

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'MEMBER_REGISTER',
      resourceType: 'users',
      resourceId: result.rows[0].id,
      details: { email },
      ipAddress: req.ip
    });

    res.status(201).json({ ...result.rows[0], membershipPlan: null, allowedBooks: null, currentBorrowed: 0 });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A member with this email already exists for this tenant' });
    }
    console.error('Create member error:', err);
    res.status(500).json({ error: 'Internal server error while creating member' });
  }
});

// POST /api/members/:id/wallet — deposit funds into a member's wallet
router.post('/:id/wallet', requirePermission('MEMBER_WALLET_MANAGE'), async (req, res) => {
  const parsed = walletDepositSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      error: 'Invalid input',
      details: parsed.error.flatten().fieldErrors
    });
  }

  const { amount: depositAmount } = parsed.data;

  try {
    const result = await pool.query(
      `UPDATE users
       SET wallet_balance = wallet_balance + $1
       WHERE id = $2 AND tenant_id = $3 AND role = 'member'
       RETURNING id, full_name AS "name", wallet_balance AS "walletBalance"`,
      [depositAmount, req.params.id, req.tenantId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Member not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Wallet deposit error:', err);
    res.status(500).json({ error: 'Internal server error while depositing to wallet' });
  }
});

// PUT /api/members/:id — update member profile
router.put('/:id', requirePermission('MEMBER_UPDATE'), async (req, res) => {
  const parsed = memberUpdateSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      error: 'Invalid input',
      details: parsed.error.flatten().fieldErrors
    });
  }

  const {
    name,
    email,
    membershipPlanId,
    expiryDate
  } = parsed.data;

  try {
    const result = await pool.query(
      `UPDATE users
       SET full_name = $1, email = $2, membership_plan_id = $3, membership_expiry = $4
       WHERE id = $5 AND tenant_id = $6 AND role = 'member'
       RETURNING id, full_name AS "name", email, wallet_balance AS "walletBalance",
                 membership_expiry AS "expiryDate", qr_code_id AS "qrCodeId"`,
      [name, email, membershipPlanId || null, expiryDate || null, req.params.id, req.tenantId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Member not found' });
    }

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'MEMBER_UPDATE',
      resourceType: 'users',
      resourceId: req.params.id,
      details: { email },
      ipAddress: req.ip
    });

    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A member with this email already exists for this tenant' });
    }
    console.error('Update member error:', err);
    res.status(500).json({ error: 'Internal server error while updating member' });
  }
});

// DELETE /api/members/:id — deactivate a member.
// Soft-delete: keeps circulation_records/audit history intact and blocks
// login, rather than hard-deleting (which would cascade-delete their loan
// history via the users -> circulation_records FK).
router.delete('/:id', requirePermission('MEMBER_DELETE'), async (req, res) => {
  try {
    const activeLoans = await pool.query(
      `SELECT COUNT(*) AS count FROM circulation_records
       WHERE member_id = $1 AND tenant_id = $2 AND status IN ('issued', 'overdue')`,
      [req.params.id, req.tenantId]
    );
    if (parseInt(activeLoans.rows[0].count) > 0) {
      return res.status(409).json({ error: 'Cannot deactivate a member with active loans. Ensure all books are returned first.' });
    }

    const result = await pool.query(
      `UPDATE users SET is_active = false WHERE id = $1 AND tenant_id = $2 AND role = 'member' RETURNING id`,
      [req.params.id, req.tenantId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Member not found' });
    }

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'MEMBER_DEACTIVATE',
      resourceType: 'users',
      resourceId: req.params.id,
      details: {},
      ipAddress: req.ip
    });

    res.json({ id: req.params.id, deactivated: true });
  } catch (err) {
    console.error('Deactivate member error:', err);
    res.status(500).json({ error: 'Internal server error while deactivating member' });
  }
});

module.exports = router;
