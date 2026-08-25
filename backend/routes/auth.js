const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
const {
  generateTokens,
  storeRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken,
  authenticateToken,
  SUBSCRIPTION_FEATURE_FLAGS,
  REFRESH_SECRET
} = require('../middleware/auth');
const { logAction } = require('../utils/audit');

const router = express.Router();

// ---------------------------------------------------------------------------
// POST /api/auth/register — creates a new tenant (with its main branch),
// a tenant_admin user, and returns real auth tokens.
// This is the REAL signup the frontend should call (no more mock timers).
// ---------------------------------------------------------------------------
router.post('/register', async (req, res) => {
  const { orgName, subdomain, adminName, adminEmail, password, tier } = req.body;

  if (!orgName || !subdomain || !adminName || !adminEmail || !password || !tier) {
    return res.status(400).json({ error: 'orgName, subdomain, adminName, adminEmail, password, and tier are required' });
  }
  if (!['basic', 'standard', 'premium'].includes(tier)) {
    return res.status(400).json({ error: 'tier must be one of basic, standard, premium' });
  }

  // Basic tier = 1 branch, Standard = 5 branches, Premium = 999 (unlimited)
  const maxBranches = tier === 'basic' ? 1 : tier === 'standard' ? 5 : 999;
  const cleanSubdomain = subdomain.toLowerCase().replace(/[^a-z0-9]/g, '');

  if (!cleanSubdomain || cleanSubdomain.length < 3) {
    return res.status(400).json({ error: 'Subdomain must be at least 3 characters (letters/numbers only)' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Create the tenant
    const tenantResult = await client.query(
      `INSERT INTO tenants (name, subdomain, subscription_tier, max_branches)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, subdomain, subscription_tier AS tier`,
      [orgName, cleanSubdomain, tier, maxBranches]
    );
    const tenant = tenantResult.rows[0];

    // 2. Create the tenant's main branch
    const branchResult = await client.query(
      `INSERT INTO branches (tenant_id, name, code, address)
       VALUES ($1, 'Main Branch', 'MAIN', 'Main library branch')
       RETURNING id, name, code`,
      [tenant.id]
    );

    // 3. Hash the password, create tenant_admin
    const passwordHash = await bcrypt.hash(password, 10);
    const userResult = await client.query(
      `INSERT INTO users (tenant_id, branch_id, email, password_hash, full_name, role)
       VALUES ($1, $2, $3, $4, $5, 'tenant_admin')
       RETURNING id, tenant_id, email, full_name, role`,
      [tenant.id, branchResult.rows[0].id, adminEmail, passwordHash, adminName]
    );
    const dbUser = userResult.rows[0];

    // 4. Issue auth tokens (just like login does)
    const tokens = generateTokens({ ...dbUser, subscription_tier: tier });
    await storeRefreshToken(dbUser.id, dbUser.tenant_id, tokens.refreshToken, new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));

    await client.query('COMMIT');

    await logAction({
      tenantId: dbUser.tenant_id,
      userId: dbUser.id,
      action: 'TENANT_REGISTER',
      resourceType: 'tenants',
      resourceId: tenant.id,
      details: { email: adminEmail, tier },
      ipAddress: req.ip
    });

    res.status(201).json({ user: { ...dbUser, subscription_tier: tier, tenant_name: tenant.name, subdomain: tenant.subdomain }, tokens });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A tenant with this subdomain or an admin user with this email already exists' });
    }
    console.error('Register tenant error:', err);
    res.status(500).json({ error: 'Internal server error while registering tenant' });
  } finally {
    client.release();
  }
});

// ---------------------------------------------------------------------------
// POST /api/auth/refresh — exchange a valid refresh token for a new token pair
// (rotation + old-token revocation).
// ---------------------------------------------------------------------------
router.post('/refresh', async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({ error: 'refreshToken is required' });
  }

  try {
    // 1. Validate the old token
    const decoded = jwt.verify(refreshToken, REFRESH_SECRET);

    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    const result = await pool.query(
      `SELECT rt.id
       FROM refresh_tokens rt
       JOIN users u ON u.id = rt.user_id
       WHERE rt.token_hash = $1
         AND rt.user_id = $2
         AND rt.tenant_id IS NOT DISTINCT FROM $3
         AND rt.revoked_at IS NULL
         AND rt.replaced_by IS NULL
         AND rt.expires_at > CURRENT_TIMESTAMP`,
      [tokenHash, decoded.userId, decoded.tenantId || null]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }
    const refreshTokenRow = result.rows[0];

    const dbUserResult = await pool.query(
      `SELECT u.id, u.tenant_id, u.email, u.password_hash, u.full_name, u.role,
              t.subscription_tier, t.name AS tenant_name, t.subdomain
       FROM users u
       LEFT JOIN tenants t ON t.id = u.tenant_id
       WHERE u.id = $1 AND u.is_active = true AND (u.tenant_id IS NULL OR t.is_active = true)`,
      [decoded.userId]
    );

    if (dbUserResult.rows.length === 0) {
      return res.status(401).json({ error: 'User no longer exists or access has been revoked' });
    }
    const dbUser = dbUserResult.rows[0];

    const user = {
      id: dbUser.id,
      tenant_id: dbUser.tenant_id,
      email: dbUser.email,
      full_name: dbUser.full_name,
      role: dbUser.role,
      subscription_tier: dbUser.subscription_tier,
      tenant_name: dbUser.tenant_name,
      subdomain: dbUser.subdomain
    };

    // 2. Issue fresh tokens
    const tokens = generateTokens(user);
    await storeRefreshToken(user.id, user.tenant_id, tokens.refreshToken, new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));

    // 3. Rotate the old token (mark it as replaced)
    if (refreshTokenRow && refreshTokenRow.id) {
      await rotateRefreshToken(refreshToken, tokens.refreshToken);
    }

    res.json({ user, tokens, featureFlags: SUBSCRIPTION_FEATURE_FLAGS[user.subscription_tier] });
  } catch (err) {
    if (err.name === 'TokenExpiredError' || err.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }
    console.error('Refresh error:', err);
    res.status(500).json({ error: 'Internal server error during token refresh' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/auth/logout — revoke the current refresh token so it can't be used again
// ---------------------------------------------------------------------------
router.post('/logout', async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({ error: 'refreshToken is required' });
  }

  try {
    const decoded = jwt.verify(refreshToken, REFRESH_SECRET);

    await revokeRefreshToken(refreshToken);

    await logAction({
      tenantId: decoded.tenantId,
      userId: decoded.userId,
      action: 'LOGOUT',
      resourceType: 'users',
      resourceId: decoded.userId,
      details: {},
      ipAddress: req.ip
    });

    res.json({ success: true });
  } catch (err) {
    if (err.name === 'TokenExpiredError' || err.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }
    console.error('Logout error:', err);
    res.status(500).json({ error: 'Internal server error during logout' });
  }
});

// ---------------------------------------------------------------------------
// GET /api/auth/me — returns the authenticated user from the DB (backend is source of truth)
// ---------------------------------------------------------------------------
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.tenant_id, u.email, u.full_name, u.role,
              t.name AS "tenantName", t.subdomain, t.subscription_tier
       FROM users u
       LEFT JOIN tenants t ON t.id = u.tenant_id
       WHERE u.id = $1`,
      [req.user.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = result.rows[0];

    res.json({
      ...user,
      featureFlags: SUBSCRIPTION_FEATURE_FLAGS[user.subscription_tier]
    });
  } catch (err) {
    console.error('Fetch current user error:', err);
    res.status(500).json({ error: 'Internal server error while fetching current user' });
  }
});

module.exports = router;
