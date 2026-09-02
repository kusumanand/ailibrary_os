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
const rateLimit = require('express-rate-limit');
const { logAction } = require('../utils/audit');
const { PLAN_FEATURE_FLAGS } = require('../middleware/rbac');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 100 : 5000,
  message: { error: 'Too many login attempts. Please try again in a few minutes.' },
  standardHeaders: true,
  legacyHeaders: false
});

// ---------------------------------------------------------------------------
// POST /api/auth/login — Real DB-backed login endpoint
// ---------------------------------------------------------------------------
router.post('/login', loginLimiter, async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const result = await pool.query(
      `SELECT u.id, u.tenant_id, u.email, u.password_hash, u.full_name, u.role, u.is_active, u.account_status,
              t.subscription_tier, t.name AS tenant_name, t.subdomain
       FROM users u
       LEFT JOIN tenants t ON t.id = u.tenant_id
       WHERE u.email = $1 AND (u.tenant_id IS NULL OR t.is_active = true)
       LIMIT 1`,
      [email]
    );

    const dbUser = result.rows[0];

    if (!dbUser) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const passwordMatches = await bcrypt.compare(password, dbUser.password_hash);
    if (!passwordMatches) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (dbUser.account_status === 'PENDING_PAYMENT' || !dbUser.is_active) {
      return res.status(403).json({
        code: 'ACCOUNT_PENDING_PAYMENT',
        error: 'Your registration is pending payment. Please complete payment to activate your membership.',
        userId: dbUser.id,
        tenantId: dbUser.tenant_id,
        subdomain: dbUser.subdomain
      });
    }

    const user = {
      id: dbUser.id,
      tenant_id: dbUser.tenant_id,
      email: dbUser.email,
      full_name: dbUser.full_name,
      role: dbUser.role,
      subscription_tier: dbUser.subscription_tier || 'basic',
      tenant_name: dbUser.tenant_name || 'Platform Admin',
      subdomain: dbUser.subdomain || 'platform'
    };

    const tokens = generateTokens(user);
    await storeRefreshToken(user.id, user.tenant_id, tokens.refreshToken, new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));

    await logAction({
      tenantId: user.tenant_id,
      userId: user.id,
      action: 'LOGIN',
      resourceType: 'users',
      resourceId: user.id,
      details: {},
      ipAddress: req.ip
    });

    const activeTier = (user.subscription_tier || 'basic').toLowerCase();
    const flags = Array.from(PLAN_FEATURE_FLAGS[activeTier] || PLAN_FEATURE_FLAGS.basic);

    res.json({
      user,
      tokens,
      featureFlags: flags
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error during login' });
  }
});

router.get('/subscription/tiers', (req, res) => {
  res.json(SUBSCRIPTION_FEATURE_FLAGS);
});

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

    await client.query('COMMIT');

    // 4. Issue auth tokens (just like login does)
    const tokens = generateTokens({ ...dbUser, subscription_tier: tier });
    await storeRefreshToken(dbUser.id, dbUser.tenant_id, tokens.refreshToken, new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));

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
// POST /api/auth/register-member — Register a new member in PENDING_PAYMENT state
// Public endpoint. No active session token is granted until plan selection & payment.
// ---------------------------------------------------------------------------
router.post(['/register-member', '/member-register'], async (req, res) => {
  try {
    const {
      fullName,
      email,
      password,
      phoneNumber,
      address,
      city,
      state,
      pincode,
      academicAffiliation,
      tenantId,
      subdomain
    } = req.body || {};

    if (!fullName || !email || !password) {
      return res.status(400).json({ code: 'VALIDATION_ERROR', error: 'Full name, email, and password are required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return res.status(400).json({ code: 'VALIDATION_ERROR', error: 'Please enter a valid email address.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ code: 'VALIDATION_ERROR', error: 'Password must be at least 6 characters long.' });
    }

    // Resolve tenant ID
    let resolvedTenantId = tenantId;
    if (!resolvedTenantId && subdomain) {
      const tenantRes = await pool.query(
        `SELECT id FROM tenants WHERE (subdomain = $1 OR name ILIKE $1) AND is_active = true LIMIT 1`,
        [subdomain.toLowerCase().trim()]
      );
      if (tenantRes.rows.length) {
        resolvedTenantId = tenantRes.rows[0].id;
      }
    }

    if (!resolvedTenantId) {
      const fallbackTenant = await pool.query(
        `SELECT id FROM tenants WHERE is_active = true ORDER BY created_at ASC LIMIT 1`
      );
      resolvedTenantId = fallbackTenant.rows[0]?.id;
    }

    if (!resolvedTenantId) {
      return res.status(400).json({ code: 'TENANT_NOT_FOUND', error: 'Library workspace not found.' });
    }

    const paymentService = require('../services/paymentService');
    const passwordHash = await bcrypt.hash(password, 10);

    const result = await paymentService.registerPendingMember({
      tenantId: resolvedTenantId,
      fullName: fullName.trim(),
      email: cleanEmail,
      phoneNumber: phoneNumber ? phoneNumber.trim() : null,
      passwordHash,
      address,
      city,
      state,
      pincode,
      academicAffiliation
    });

    res.status(201).json({
      success: true,
      status: 'PENDING_PAYMENT',
      nextStep: 'PLAN_SELECTION',
      userId: result.userId,
      tenantId: resolvedTenantId,
      message: 'Pending registration created. Please select a membership plan to complete activation.'
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ code: err.code, error: err.message });
    }
    console.error('Member registration error:', err);
    res.status(500).json({ code: 'INTERNAL_SERVER_ERROR', error: 'Failed to process member registration.' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/auth/forgot-password — Request a secure password reset token
// ---------------------------------------------------------------------------
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body || {};

  if (!email || typeof email !== 'string') {
    return res.status(400).json({ error: 'Email is required' });
  }

  const cleanEmail = email.trim().toLowerCase();

  try {
    const userRes = await pool.query(
      `SELECT id, tenant_id, email, full_name FROM users WHERE email = $1 AND is_active = true LIMIT 1`,
      [cleanEmail]
    );

    if (userRes.rows.length > 0) {
      const user = userRes.rows[0];
      const resetToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await pool.query(
        `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
         VALUES ($1, $2, $3)`,
        [user.id, tokenHash, expiresAt]
      );

      // Async Non-blocking Communication Dispatch
      const communicationService = require('../services/communicationService');
      communicationService.emitEvent('PASSWORD_RESET_REQUESTED', {
        tenantId: user.tenant_id,
        userId: user.id,
        recipientEmail: cleanEmail,
        eventId: `evt_pwd_reset_${Date.now()}`,
        category: 'security',
        priority: 'high',
        variables: {
          reset_link: `http://localhost:3000/reset-password?token=${resetToken}`
        }
      });

      await logAction({
        tenantId: user.tenant_id,
        userId: user.id,
        action: 'FORGOT_PASSWORD_REQUESTED',
        resourceType: 'users',
        resourceId: user.id,
        details: { email: cleanEmail },
        ipAddress: req.ip
      });
    }

    // Always respond with success message to prevent account enumeration
    res.json({
      success: true,
      message: 'If this email address is registered, password reset instructions have been dispatched.'
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ error: 'Internal server error processing password reset request' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/auth/reset-password — Complete password reset with single-use token
// ---------------------------------------------------------------------------
router.post('/reset-password', async (req, res) => {
  const { token, password } = req.body || {};

  if (!token || !password) {
    return res.status(400).json({ error: 'Token and new password are required' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long' });
  }

  try {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const tokenRes = await pool.query(
      `SELECT prt.id, prt.user_id, prt.expires_at, prt.used_at, u.tenant_id, u.email
       FROM password_reset_tokens prt
       JOIN users u ON u.id = prt.user_id
       WHERE prt.token_hash = $1
         AND prt.used_at IS NULL
         AND prt.expires_at > CURRENT_TIMESTAMP`,
      [tokenHash]
    );

    if (tokenRes.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid or expired password reset token' });
    }

    const resetRecord = tokenRes.rows[0];
    const passwordHash = await bcrypt.hash(password, 10);

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Update password
      await client.query(
        `UPDATE users SET password_hash = $1 WHERE id = $2`,
        [passwordHash, resetRecord.user_id]
      );

      // Mark token as used
      await client.query(
        `UPDATE password_reset_tokens SET used_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [resetRecord.id]
      );

      // Revoke all existing refresh tokens for security
      await client.query(
        `UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE user_id = $1 AND revoked_at IS NULL`,
        [resetRecord.user_id]
      );

      await client.query('COMMIT');
    } catch (txErr) {
      await client.query('ROLLBACK');
      throw txErr;
    } finally {
      client.release();
    }

    // Async Non-blocking Security Notification
    const communicationService = require('../services/communicationService');
    communicationService.emitEvent('ACCOUNT_SECURITY_ALERT', {
      tenantId: resetRecord.tenant_id,
      userId: resetRecord.user_id,
      recipientEmail: resetRecord.email,
      eventId: `evt_pwd_changed_${Date.now()}`,
      category: 'security',
      priority: 'high',
      variables: {
        security_event_title: 'Password Changed Successfully',
        security_event_description: 'Your account password was changed.',
        ip_address: req.ip || 'Local',
        timestamp: new Date().toISOString()
      }
    });

    await logAction({
      tenantId: resetRecord.tenant_id,
      userId: resetRecord.user_id,
      action: 'PASSWORD_RESET_SUCCESS',
      resourceType: 'users',
      resourceId: resetRecord.user_id,
      details: { email: resetRecord.email },
      ipAddress: req.ip
    });

    res.json({
      success: true,
      message: 'Password updated successfully. You can now log in with your new password.'
    });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ error: 'Internal server error updating password' });
  }
});

module.exports = router;
