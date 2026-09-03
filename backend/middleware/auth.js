const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const pool = require('../db/pool');
const { SUBSCRIPTION_FEATURE_FLAGS } = require('../config/featureFlags');

const insecureSecret = (value) => !value || value.length < 32 || /^change_me/i.test(value);
if (process.env.NODE_ENV === 'production' && (insecureSecret(process.env.JWT_SECRET) || insecureSecret(process.env.REFRESH_SECRET))) {
  throw new Error('JWT_SECRET and REFRESH_SECRET must be configured in production');
}
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(48).toString('hex');
const REFRESH_SECRET = process.env.REFRESH_SECRET || crypto.randomBytes(48).toString('hex');

function generateTokens(user) {
  const payload = {
    userId: user.id,
    tenantId: user.tenant_id,
    role: user.role,
    email: user.email,
    tier: user.subscription_tier || 'basic'
  };

  const accessToken = jwt.sign(payload, JWT_SECRET, { expiresIn: '15m' });
  const refreshToken = jwt.sign({ userId: user.id, tenantId: user.tenant_id }, REFRESH_SECRET, { expiresIn: '7d' });

  return { accessToken, refreshToken };
}

/**
 * Stores a refresh token hash so we can revoke / rotate on logout & refresh.
 */
async function storeRefreshToken(userId, tenantId, refreshToken, expiresAt) {
  const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
  await pool.query(
    `INSERT INTO refresh_tokens (user_id, tenant_id, token_hash, expires_at)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (token_hash) DO NOTHING`,
    [userId, tenantId || null, tokenHash, expiresAt]
  );
}

async function revokeRefreshToken(refreshToken) {
  const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
  await pool.query(`UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE token_hash = $1`, [tokenHash]);
}

async function rotateRefreshToken(oldRefreshToken, newRefreshToken) {
  const tokenHash = crypto.createHash('sha256').update(oldRefreshToken).digest('hex');
  const newTokenHash = crypto.createHash('sha256').update(newRefreshToken).digest('hex');

  const result = await pool.query(
    `UPDATE refresh_tokens
     SET replaced_by = $2, revoked_at = CURRENT_TIMESTAMP
     WHERE token_hash = $1
     RETURNING token_hash`,
    [tokenHash, newTokenHash]
  );
  return result.rows.length > 0;
}

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = (authHeader && authHeader.split(' ')[1]) || req.query.token;

  if (!token) {
    return res.status(401).json({ error: 'Please log in to continue.' });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(401).json({ code: 'INVALID_TOKEN', error: 'Your session has expired. Please log in again.' });
    }
    req.user = decoded;
    next();
  });
}

function enforceTenantIsolation(req, res, next) {
  const headerTenant = req.headers['x-tenant-id'];
  const isSuperAdmin = req.user && req.user.role === 'super_admin';

  // Super admin operates at platform level (no tenant). They may pass an
  // explicit x-tenant-id header to scope a query to a specific tenant.
  if (isSuperAdmin) {
    req.tenantId = headerTenant || null;
    return next();
  }

  if (req.user && req.user.tenantId) {
    if (headerTenant && headerTenant !== req.user.tenantId) {
      return res.status(403).json({ error: 'You do not have permission to access another library\'s data.' });
    }
    req.tenantId = req.user.tenantId;
    return next();
  }

  return res.status(403).json({ error: 'Library workspace ID is missing. Please log in again.' });
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        error: 'You do not have permission to perform this action.',
        requiredRoles: allowedRoles,
        userRole: req.user ? req.user.role : 'none'
      });
    }
    next();
  };
}

// Roles allowed to perform write/staff actions (create, issue, register, etc.)
// Regular 'member' and 'guest' accounts can read data but cannot perform these.
const STAFF_ROLES = ['super_admin', 'tenant_admin', 'librarian', 'assistant_librarian'];

module.exports = {
  generateTokens,
  storeRefreshToken,
  revokeRefreshToken,
  rotateRefreshToken,
  authenticateToken,
  enforceTenantIsolation,
  authorizeRoles,
  STAFF_ROLES,
  SUBSCRIPTION_FEATURE_FLAGS,
  JWT_SECRET,
  REFRESH_SECRET
};
