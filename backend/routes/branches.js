const express = require('express');
const pool = require('../db/pool');
const { authenticate, requireTenant, requirePermission, requireFeature } = require('../middleware/rbac');
const { logAction } = require('../utils/audit');

const router = express.Router();

router.use(authenticate, requireTenant);

// GET /api/branches — list branches for this tenant
router.get('/', requirePermission('BRANCH_VIEW'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, code, address, contact_phone AS "contactPhone", created_at AS "createdAt"
       FROM branches
       WHERE tenant_id = $1 AND is_active = true
       ORDER BY created_at ASC`,
      [req.tenantId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('List branches error:', err);
    res.status(500).json({ error: 'Internal server error while listing branches' });
  }
});

// POST /api/branches — create a branch (Standard+ tenants only)
router.post('/', requirePermission('BRANCH_CREATE'), requireFeature('MULTI_BRANCH'), async (req, res) => {
  const { name, code, address, contactPhone } = req.body;

  if (!name || !code) {
    return res.status(400).json({ error: 'name and code are required' });
  }

  try {
    const tenantResult = await pool.query('SELECT max_branches FROM tenants WHERE id = $1', [req.tenantId]);
    if (tenantResult.rows.length === 0) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    const countResult = await pool.query(
      'SELECT COUNT(*) AS count FROM branches WHERE tenant_id = $1 AND is_active = true',
      [req.tenantId]
    );
    if (parseInt(countResult.rows[0].count) >= tenantResult.rows[0].max_branches) {
      return res.status(403).json({ error: `Branch limit reached for your current plan (${tenantResult.rows[0].max_branches} branches)` });
    }

    const result = await pool.query(
      `INSERT INTO branches (tenant_id, name, code, address, contact_phone)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, code, address, contact_phone AS "contactPhone", created_at AS "createdAt"`,
      [req.tenantId, name, code, address || null, contactPhone || null]
    );

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'BRANCH_CREATE',
      resourceType: 'branches',
      resourceId: result.rows[0].id,
      details: { name, code },
      ipAddress: req.ip
    });

    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A branch with this code already exists for this tenant' });
    }
    console.error('Create branch error:', err);
    res.status(500).json({ error: 'Internal server error while creating branch' });
  }
});

// PUT /api/branches/:id — update a branch
router.put('/:id', requirePermission('BRANCH_UPDATE'), async (req, res) => {
  const { name, code, address, contactPhone } = req.body;

  if (!name || !code) {
    return res.status(400).json({ error: 'name and code are required' });
  }

  try {
    const result = await pool.query(
      `UPDATE branches
       SET name = $1, code = $2, address = $3, contact_phone = $4
       WHERE id = $5 AND tenant_id = $6
       RETURNING id, name, code, address, contact_phone AS "contactPhone"`,
      [name, code, address || null, contactPhone || null, req.params.id, req.tenantId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Branch not found' });
    }

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'BRANCH_UPDATE',
      resourceType: 'branches',
      resourceId: req.params.id,
      details: { name, code },
      ipAddress: req.ip
    });

    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A branch with this code already exists for this tenant' });
    }
    console.error('Update branch error:', err);
    res.status(500).json({ error: 'Internal server error while updating branch' });
  }
});

// DELETE /api/branches/:id — deactivate a branch.
// Blocked if the branch still has staff assigned or non-returned book copies,
// since book_copies.branch_id is NOT NULL with ON DELETE CASCADE and staff
// still need a home branch.
router.delete('/:id', requirePermission('BRANCH_DELETE'), async (req, res) => {
  try {
    const staffCheck = await pool.query(
      `SELECT COUNT(*) AS count FROM users WHERE branch_id = $1 AND tenant_id = $2 AND is_active = true`,
      [req.params.id, req.tenantId]
    );
    if (parseInt(staffCheck.rows[0].count) > 0) {
      return res.status(409).json({ error: 'Cannot deactivate a branch with staff still assigned to it. Reassign staff first.' });
    }

    const copiesCheck = await pool.query(
      `SELECT COUNT(*) AS count FROM book_copies WHERE branch_id = $1 AND tenant_id = $2`,
      [req.params.id, req.tenantId]
    );
    if (parseInt(copiesCheck.rows[0].count) > 0) {
      return res.status(409).json({ error: 'Cannot deactivate a branch with book copies still assigned to it. Transfer inventory first.' });
    }

    const result = await pool.query(
      `UPDATE branches SET is_active = false WHERE id = $1 AND tenant_id = $2 RETURNING id`,
      [req.params.id, req.tenantId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Branch not found' });
    }

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'BRANCH_DEACTIVATE',
      resourceType: 'branches',
      resourceId: req.params.id,
      details: {},
      ipAddress: req.ip
    });

    res.json({ id: req.params.id, deactivated: true });
  } catch (err) {
    console.error('Deactivate branch error:', err);
    res.status(500).json({ error: 'Internal server error while deactivating branch' });
  }
});

module.exports = router;
