const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const pool = require('../db/pool');

const insecureSecret = (value) => !value || value.length < 32 || /^change_me/i.test(value);
if (process.env.NODE_ENV === 'production' && (insecureSecret(process.env.JWT_SECRET) || insecureSecret(process.env.REFRESH_SECRET))) {
  throw new Error('JWT_SECRET and REFRESH_SECRET must be configured in production');
}
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(48).toString('hex');
const REFRESH_SECRET = process.env.REFRESH_SECRET || crypto.randomBytes(48).toString('hex');

const SUBSCRIPTION_FEATURE_FLAGS = {
  basic: {
    max_branches: 1,
    multi_branch: false,
    rfid: false,
    drm: false,
    ai_engine: false,
    erp: false,
    notifications: ['email'],
    "2fa": false,
    white_label: false
  },
  standard: {
    max_branches: 5,
    multi_branch: true,
    rfid: false,
    drm: false,
    ai_engine: false,
    erp: true,
    notifications: ['email', 'sms', 'whatsapp'],
    "2fa": false,
    white_label: false
  },
  premium: {
    max_branches: 999,
    multi_branch: true,
    rfid: true,
    drm: true,
    ai_engine: true,
    erp: true,
    notifications: ['email', 'sms', 'whatsapp', 'push'],
    "2fa": true,
    white_label: true
  }
};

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
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(401).json({ code: 'INVALID_TOKEN', error: 'Invalid or expired token' });
    }
    req.user = decoded;
    next();
  });
}

function enforceTenantIsolation(req, res, next) {
  const headerTenant = req.headers['x-tenant-id'];

  // Super admin operates at platform level (no tenant). They may pass an
  // explicit x-tenant-id header to scope a query to a specific tenant.
  if (req.user && req.user.role === 'super_admin') {
    req.tenantId = headerTenant || null;
    return next();
  }

  if (req.user && req.user.tenantId) {
    if (headerTenant && headerTenant !== req.user.tenantId) {
      return res.status(403).json({ error: 'Tenant access violation: Cross-tenant operation forbidden' });
    }
    req.tenantId = req.user.tenantId;
  } else if (headerTenant) {
    req.tenantId = headerTenant;
  } else {
    return res.status(400).json({ error: 'Missing tenant identification header' });
  }
  next();
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        error: 'Forbidden: Insufficient privileges for action',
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
