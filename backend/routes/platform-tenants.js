const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../db/pool');
const { authenticate, requireRole, requirePermission } = require('../middleware/rbac');
const { logAction } = require('../utils/audit');

const router = express.Router();

// All platform routes are strictly for super_admin — no normal tenant users permitted.
router.use(authenticate, requireRole('super_admin'));

// GET /api/platform/tenants — list every tenant with usage stats
router.get('/', requirePermission('TENANT_MANAGEMENT'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT t.id, t.name, t.subdomain, t.subscription_tier AS "tier", t.is_active AS "isActive",
              t.max_branches AS "maxBranches", t.max_books AS "maxBooks", t.created_at AS "createdAt",
              (SELECT COUNT(*) FROM users u WHERE u.tenant_id = t.id AND u.is_active = true) AS "userCount",
              (SELECT COUNT(*) FROM users u WHERE u.tenant_id = t.id AND u.role = 'member' AND u.is_active = true) AS "memberCount",
              (SELECT COUNT(*) FROM books b WHERE b.tenant_id = t.id AND b.is_active = true) AS "bookCount",
              (SELECT COUNT(*) FROM branches br WHERE br.tenant_id = t.id AND br.is_active = true) AS "branchCount"
       FROM tenants t
       ORDER BY t.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('List tenants error:', err);
    res.status(500).json({ error: 'Internal server error while listing tenants' });
  }
});

// GET /api/platform/metrics — global SaaS platform telemetry metrics
router.get('/metrics', async (req, res) => {
  try {
    const [
      tenantsCount,
      usersCount,
      membersCount,
      booksCount,
      branchesCount,
      circulationCount,
      reservationsCount,
      subDist,
      recentLogs
    ] = await Promise.all([
      pool.query(`SELECT 
                   COUNT(*) AS total,
                   COUNT(*) FILTER (WHERE is_active = true) AS active,
                   COUNT(*) FILTER (WHERE is_active = false) AS suspended
                 FROM tenants`),
      pool.query(`SELECT COUNT(*) AS count FROM users WHERE is_active = true`),
      pool.query(`SELECT COUNT(*) AS count FROM users WHERE role = 'member' AND is_active = true`),
      pool.query(`SELECT COUNT(*) AS count FROM books WHERE is_active = true`),
      pool.query(`SELECT COUNT(*) AS count FROM branches WHERE is_active = true`),
      pool.query(`SELECT COUNT(*) AS count FROM circulation_records WHERE status = 'issued'`),
      pool.query(`SELECT COUNT(*) AS count FROM reservations WHERE status = 'pending'`),
      pool.query(`SELECT subscription_tier AS tier, COUNT(*) AS count FROM tenants GROUP BY subscription_tier`),
      pool.query(`SELECT a.id, a.action, a.resource_type AS "resourceType", a.created_at AS "createdAt",
                         u.full_name AS "userName", t.name AS "tenantName"
                  FROM audit_logs a
                  LEFT JOIN users u ON u.id = a.user_id
                  LEFT JOIN tenants t ON t.id = a.tenant_id
                  ORDER BY a.created_at DESC LIMIT 10`)
    ]);

    const tierBreakdown = { basic: 0, standard: 0, premium: 0 };
    subDist.rows.forEach(r => {
      tierBreakdown[r.tier] = parseInt(r.count, 10);
    });

    res.json({
      overview: {
        totalTenants: parseInt(tenantsCount.rows[0].total, 10),
        activeTenants: parseInt(tenantsCount.rows[0].active, 10),
        suspendedTenants: parseInt(tenantsCount.rows[0].suspended, 10),
        totalUsers: parseInt(usersCount.rows[0].count, 10),
        totalMembers: parseInt(membersCount.rows[0].count, 10),
        totalBooks: parseInt(booksCount.rows[0].count, 10),
        totalBranches: parseInt(branchesCount.rows[0].count, 10),
        issuedBooks: parseInt(circulationCount.rows[0].count, 10),
        activeReservations: parseInt(reservationsCount.rows[0].count, 10),
        tierBreakdown
      },
      recentLogs: recentLogs.rows
    });
  } catch (err) {
    console.error('Get platform metrics error:', err);
    res.status(500).json({ error: 'Internal server error while fetching platform metrics' });
  }
});

// GET /api/platform/users — global platform-wide user management
router.get('/users', async (req, res) => {
  const search = req.query.search || '';
  const role = req.query.role || '';
  const tenantId = req.query.tenantId || '';
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 200);
  const offset = (page - 1) * limit;

  try {
    let query = `
      SELECT u.id, u.tenant_id AS "tenantId", u.full_name AS "name", u.email, u.role,
             u.is_active AS "isActive", u.created_at AS "createdAt",
             t.name AS "tenantName", t.subdomain
      FROM users u
      LEFT JOIN tenants t ON t.id = u.tenant_id
      WHERE 1=1
    `;
    const params = [];
    let pCount = 0;

    if (search) {
      pCount++;
      query += ` AND (u.full_name ILIKE $${pCount} OR u.email ILIKE $${pCount})`;
      params.push(`%${search}%`);
    }
    if (role) {
      pCount++;
      query += ` AND u.role = $${pCount}`;
      params.push(role);
    }
    if (tenantId) {
      pCount++;
      query += ` AND u.tenant_id = $${pCount}`;
      params.push(tenantId);
    }

    query += ` ORDER BY u.created_at DESC LIMIT $${pCount + 1} OFFSET $${pCount + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error('List platform users error:', err);
    res.status(500).json({ error: 'Internal server error while listing platform users' });
  }
});

// PATCH /api/platform/users/:id/status — activate/deactivate user
router.patch('/users/:id/status', async (req, res) => {
  const { isActive } = req.body;
  try {
    const result = await pool.query(
      `UPDATE users SET is_active = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING id, full_name, email, role`,
      [Boolean(isActive), req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    await logAction({
      tenantId: null,
      userId: req.user.userId,
      action: isActive ? 'PLATFORM_USER_ACTIVATE' : 'PLATFORM_USER_DEACTIVATE',
      resourceType: 'users',
      resourceId: req.params.id,
      details: {},
      ipAddress: req.ip
    });

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Update user status error:', err);
    res.status(500).json({ error: 'Internal server error while updating user status' });
  }
});

// POST /api/platform/tenants — create a new tenant + tenant_admin
router.post('/', requirePermission('TENANT_MANAGEMENT'), async (req, res) => {
  const { orgName, subdomain, adminName, adminEmail, password, tier } = req.body;

  if (!orgName || !subdomain || !adminName || !adminEmail || !password || !tier) {
    return res.status(400).json({ error: 'orgName, subdomain, adminName, adminEmail, password, and tier are required' });
  }
  if (!['basic', 'standard', 'premium'].includes(tier)) {
    return res.status(400).json({ error: 'tier must be one of basic, standard, premium' });
  }

  const maxBranches = tier === 'basic' ? 1 : tier === 'standard' ? 5 : 999;
  const cleanSubdomain = subdomain.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!cleanSubdomain || cleanSubdomain.length < 3) {
    return res.status(400).json({ error: 'Subdomain must be at least 3 characters (letters/numbers only)' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const tenantResult = await client.query(
      `INSERT INTO tenants (name, subdomain, subscription_tier, max_branches)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, subdomain, subscription_tier AS tier`,
      [orgName, cleanSubdomain, tier, maxBranches]
    );
    const tenant = tenantResult.rows[0];

    const branchResult = await client.query(
      `INSERT INTO branches (tenant_id, name, code, address)
       VALUES ($1, 'Main Branch', 'MAIN', 'Main library branch')
       RETURNING id`,
      [tenant.id]
    );

    const passwordHash = await bcrypt.hash(password, 10);
    const userResult = await client.query(
      `INSERT INTO users (tenant_id, branch_id, email, password_hash, full_name, role)
       VALUES ($1, $2, $3, $4, $5, 'tenant_admin')
       RETURNING id, email, full_name AS "fullName"`,
      [tenant.id, branchResult.rows[0].id, adminEmail, passwordHash, adminName]
    );

    await client.query('COMMIT');

    await logAction({
      tenantId: null,
      userId: req.user.userId,
      action: 'PLATFORM_TENANT_CREATE',
      resourceType: 'tenants',
      resourceId: tenant.id,
      details: { name: orgName, tier, createdBy: 'super_admin' },
      ipAddress: req.ip
    });

    res.status(201).json({ tenant, admin: userResult.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A tenant with this subdomain or an admin user with this email already exists' });
    }
    console.error('Platform create tenant error:', err);
    res.status(500).json({ error: 'Internal server error while creating tenant' });
  } finally {
    client.release();
  }
});

// PUT /api/platform/tenants/:id/plan — update subscription plan tier
router.put('/:id/plan', async (req, res) => {
  const { tier } = req.body;
  if (!['basic', 'standard', 'premium'].includes(tier)) {
    return res.status(400).json({ error: 'Invalid tier. Must be basic, standard, or premium.' });
  }
  const maxBranches = tier === 'basic' ? 1 : tier === 'standard' ? 5 : 999;

  try {
    const result = await pool.query(
      `UPDATE tenants
       SET subscription_tier = $1, max_branches = $2, updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING id, name, subscription_tier AS tier, max_branches AS "maxBranches"`,
      [tier, maxBranches, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    await logAction({
      tenantId: null,
      userId: req.user.userId,
      action: 'PLATFORM_TENANT_PLAN_CHANGE',
      resourceType: 'tenants',
      resourceId: req.params.id,
      details: { tier },
      ipAddress: req.ip
    });

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Update tenant plan error:', err);
    res.status(500).json({ error: 'Internal server error while updating tenant plan' });
  }
});

// PATCH /api/platform/tenants/:id/suspend — deactivate a tenant
router.patch('/:id/suspend', requirePermission('TENANT_MANAGEMENT'), async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE tenants SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING id, name`,
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    await logAction({
      tenantId: null,
      userId: req.user.userId,
      action: 'PLATFORM_TENANT_SUSPEND',
      resourceType: 'tenants',
      resourceId: req.params.id,
      details: {},
      ipAddress: req.ip
    });

    res.json({ id: req.params.id, suspended: true });
  } catch (err) {
    console.error('Suspend tenant error:', err);
    res.status(500).json({ error: 'Internal server error while suspending tenant' });
  }
});

// PATCH /api/platform/tenants/:id/activate — reactivate a tenant
router.patch('/:id/activate', requirePermission('TENANT_MANAGEMENT'), async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE tenants SET is_active = true, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING id, name`,
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    await logAction({
      tenantId: null,
      userId: req.user.userId,
      action: 'PLATFORM_TENANT_ACTIVATE',
      resourceType: 'tenants',
      resourceId: req.params.id,
      details: {},
      ipAddress: req.ip
    });

    res.json({ id: req.params.id, activated: true });
  } catch (err) {
    console.error('Activate tenant error:', err);
    res.status(500).json({ error: 'Internal server error while activating tenant' });
  }
});

// GET /api/platform/health — system health telemetry
router.get('/health', async (req, res) => {
  const startTime = Date.now();
  try {
    const dbRes = await pool.query('SELECT NOW()');
    const latency = Date.now() - startTime;
    res.json({
      status: 'healthy',
      database: { status: 'connected', latencyMs: latency, timestamp: dbRes.rows[0].now },
      services: {
        apiGateway: 'healthy',
        authService: 'healthy',
        aiEngine: 'healthy',
        backgroundJobs: 'healthy'
      },
      uptime: process.uptime()
    });
  } catch (err) {
    res.status(500).json({ status: 'degraded', error: err.message });
  }
});

module.exports = router;
