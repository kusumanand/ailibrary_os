const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../db/pool');
const { authenticate, requireTenant, requirePermission } = require('../middleware/rbac');
const { logAction } = require('../utils/audit');

const router = express.Router();

router.use(authenticate, requireTenant);

const STAFF_ROLES = ['librarian', 'assistant_librarian'];

// GET /api/staff — list librarians & assistant librarians for this tenant
router.get('/', requirePermission('STAFF_VIEW'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, full_name AS "name", email, role, branch_id AS "branchId", created_at AS "createdAt"
       FROM users
       WHERE tenant_id = $1 AND role = ANY($2) AND is_active = true
       ORDER BY created_at DESC`,
      [req.tenantId, STAFF_ROLES]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('List staff error:', err);
    res.status(500).json({ error: 'Internal server error while listing staff' });
  }
});

// POST /api/staff — create a librarian or assistant librarian
router.post('/', requirePermission('STAFF_CREATE'), async (req, res) => {
  const { name, email, password, role, branchId } = req.body;

  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: 'name, email, password, and role are required' });
  }
  if (!STAFF_ROLES.includes(role)) {
    return res.status(400).json({ error: `role must be one of: ${STAFF_ROLES.join(', ')}` });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'password must be at least 8 characters' });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (tenant_id, branch_id, email, password_hash, full_name, role)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, full_name AS "name", email, role, branch_id AS "branchId", created_at AS "createdAt"`,
      [req.tenantId, branchId || null, email, passwordHash, name, role]
    );

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'STAFF_CREATE',
      resourceType: 'users',
      resourceId: result.rows[0].id,
      details: { email, role },
      ipAddress: req.ip
    });

    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A staff account with this email already exists for this tenant' });
    }
    console.error('Create staff error:', err);
    res.status(500).json({ error: 'Internal server error while creating staff account' });
  }
});

// PUT /api/staff/:id — update a staff member's details or role
router.put('/:id', requirePermission('STAFF_UPDATE'), async (req, res) => {
  const { name, email, role, branchId } = req.body;

  if (!name || !email || !role) {
    return res.status(400).json({ error: 'name, email, and role are required' });
  }
  if (!STAFF_ROLES.includes(role)) {
    return res.status(400).json({ error: `role must be one of: ${STAFF_ROLES.join(', ')}` });
  }

  try {
    const result = await pool.query(
      `UPDATE users
       SET full_name = $1, email = $2, role = $3, branch_id = $4
       WHERE id = $5 AND tenant_id = $6 AND role = ANY($7)
       RETURNING id, full_name AS "name", email, role, branch_id AS "branchId"`,
      [name, email, role, branchId || null, req.params.id, req.tenantId, STAFF_ROLES]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Staff member not found' });
    }

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'STAFF_UPDATE',
      resourceType: 'users',
      resourceId: req.params.id,
      details: { email, role },
      ipAddress: req.ip
    });

    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A staff account with this email already exists for this tenant' });
    }
    console.error('Update staff error:', err);
    res.status(500).json({ error: 'Internal server error while updating staff account' });
  }
});

// DELETE /api/staff/:id — deactivate a staff account (revokes access, keeps audit history)
router.delete('/:id', requirePermission('STAFF_DELETE'), async (req, res) => {
  if (req.params.id === req.user.userId) {
    return res.status(400).json({ error: 'You cannot deactivate your own account' });
  }

  try {
    const result = await pool.query(
      `UPDATE users SET is_active = false
       WHERE id = $1 AND tenant_id = $2 AND role = ANY($3)
       RETURNING id`,
      [req.params.id, req.tenantId, STAFF_ROLES]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Staff member not found' });
    }

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'STAFF_DEACTIVATE',
      resourceType: 'users',
      resourceId: req.params.id,
      details: {},
      ipAddress: req.ip
    });

    res.json({ id: req.params.id, deactivated: true });
  } catch (err) {
    console.error('Deactivate staff error:', err);
    res.status(500).json({ error: 'Internal server error while deactivating staff account' });
  }
});

module.exports = router;
