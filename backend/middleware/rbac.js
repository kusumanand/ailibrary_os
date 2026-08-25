const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
const { JWT_SECRET } = require('./auth');

// Standard Subscription Plan Feature Flags Mapping (High-Performance In-Memory Cache backed by DB)
const PLAN_FEATURE_FLAGS = {
  basic: new Set([
    'CORE_BOOK_MANAGEMENT', 'MEMBER_MANAGEMENT', 'CIRCULATION', 'RESERVATIONS',
    'FINE_MANAGEMENT', 'BASIC_REPORTS', 'EMAIL_NOTIFICATIONS', 'SINGLE_BRANCH', 'BARCODE'
  ]),
  standard: new Set([
    'CORE_BOOK_MANAGEMENT', 'MEMBER_MANAGEMENT', 'CIRCULATION', 'RESERVATIONS',
    'FINE_MANAGEMENT', 'BASIC_REPORTS', 'EMAIL_NOTIFICATIONS', 'SINGLE_BRANCH', 'BARCODE',
    'MULTI_BRANCH', 'ERP', 'PROCUREMENT', 'VENDOR_MANAGEMENT', 'PURCHASE_ORDERS',
    'BUDGET_MANAGEMENT', 'DIGITAL_LIBRARY', 'SMS', 'WHATSAPP', 'ADVANCED_REPORTS', 'BRANCH_ANALYTICS'
  ]),
  premium: new Set([
    'CORE_BOOK_MANAGEMENT', 'MEMBER_MANAGEMENT', 'CIRCULATION', 'RESERVATIONS',
    'FINE_MANAGEMENT', 'BASIC_REPORTS', 'EMAIL_NOTIFICATIONS', 'SINGLE_BRANCH', 'BARCODE',
    'MULTI_BRANCH', 'ERP', 'PROCUREMENT', 'VENDOR_MANAGEMENT', 'PURCHASE_ORDERS',
    'BUDGET_MANAGEMENT', 'DIGITAL_LIBRARY', 'SMS', 'WHATSAPP', 'ADVANCED_REPORTS', 'BRANCH_ANALYTICS',
    'AI_ENGINE', 'AI_RECOMMENDATIONS', 'AI_DEMAND_FORECAST', 'AI_DEAD_STOCK', 'READING_ANALYTICS',
    'RFID', 'DRM', 'CUSTOM_REPORT_BUILDER', 'CUSTOM_REPORTS', '2FA', 'WHITE_LABEL', 'WHITELABEL', 'ADVANCED_ANALYTICS'
  ])
};

// Standard Role Permissions Mapping
const ROLE_PERMISSIONS = {
  super_admin: new Set([
    'TENANT_MANAGEMENT', 'SUBSCRIPTION_MANAGEMENT', 'PLAN_MANAGEMENT', 'FEATURE_FLAG_MANAGEMENT',
    'PLATFORM_ANALYTICS', 'PLATFORM_AUDIT_LOGS', 'SYSTEM_MONITORING', 'SYSTEM_SETTINGS',
    'AUDIT_LOG_VIEW', 'SUBSCRIPTION_VIEW', 'SUBSCRIPTION_MANAGE'
  ]),
  tenant_admin: new Set([
    'BOOK_VIEW', 'BOOK_SEARCH', 'BOOK_CREATE', 'BOOK_UPDATE', 'BOOK_DELETE', 'BOOK_BULK_IMPORT', 'BOOK_BARCODE_SCAN', 'BOOK_RFID_SCAN',
    'MEMBER_VIEW', 'MEMBER_CREATE', 'MEMBER_UPDATE', 'MEMBER_DELETE', 'MEMBERSHIP_MANAGE', 'MEMBER_WALLET_MANAGE',
    'CIRCULATION_VIEW', 'BOOK_ISSUE', 'BOOK_RETURN', 'BOOK_RENEW', 'RESERVATION_MANAGE', 'RESERVATION_VIEW',
    'FINE_VIEW', 'FINE_CONFIGURE', 'FINE_COLLECT', 'FINE_PARTIAL_PAYMENT',
    'STAFF_VIEW', 'STAFF_CREATE', 'STAFF_UPDATE', 'STAFF_DELETE', 'STAFF_PERMISSION_MANAGE',
    'REPORT_VIEW', 'REPORT_EXPORT', 'CUSTOM_REPORT_CREATE',
    'BRANCH_VIEW', 'BRANCH_CREATE', 'BRANCH_UPDATE', 'BRANCH_DELETE',
    'VENDOR_VIEW', 'VENDOR_MANAGE', 'PURCHASE_ORDER_MANAGE', 'BUDGET_MANAGE',
    'DIGITAL_LIBRARY_VIEW', 'EBOOK_MANAGE', 'DRM_MANAGE',
    'AI_INSIGHTS_VIEW', 'AI_RECOMMENDATIONS', 'AI_DEMAND_FORECAST', 'AI_DEAD_STOCK', 'READING_ANALYTICS',
    'SUBSCRIPTION_VIEW', 'SUBSCRIPTION_MANAGE', 'TENANT_SETTINGS_VIEW', 'TENANT_SETTINGS_MANAGE', 'AUDIT_LOG_VIEW'
  ]),
  librarian: new Set([
    'BOOK_VIEW', 'BOOK_SEARCH', 'BOOK_CREATE', 'BOOK_UPDATE', 'BOOK_BARCODE_SCAN', 'BOOK_RFID_SCAN',
    'MEMBER_VIEW', 'MEMBER_CREATE', 'MEMBER_UPDATE', 'MEMBER_WALLET_MANAGE',
    'CIRCULATION_VIEW', 'BOOK_ISSUE', 'BOOK_RETURN', 'BOOK_RENEW', 'RESERVATION_MANAGE', 'RESERVATION_VIEW',
    'FINE_VIEW', 'FINE_COLLECT', 'FINE_PARTIAL_PAYMENT',
    'REPORT_VIEW', 'REPORT_EXPORT',
    'BRANCH_VIEW', 'VENDOR_VIEW', 'DIGITAL_LIBRARY_VIEW', 'EBOOK_MANAGE', 'AI_INSIGHTS_VIEW', 'AI_RECOMMENDATIONS'
  ]),
  assistant_librarian: new Set([
    'BOOK_VIEW', 'BOOK_SEARCH', 'BOOK_BARCODE_SCAN',
    'MEMBER_VIEW',
    'CIRCULATION_VIEW', 'BOOK_ISSUE', 'BOOK_RETURN', 'BOOK_RENEW', 'RESERVATION_VIEW',
    'FINE_VIEW', 'REPORT_VIEW', 'BRANCH_VIEW',
    'AI_INSIGHTS_VIEW', 'AI_RECOMMENDATIONS'
  ]),
  member: new Set([
    'BOOK_VIEW', 'BOOK_SEARCH', 'BOOK_RESERVE', 'BOOK_RENEW',
    'MY_PROFILE', 'MY_BORROWED_BOOKS', 'MY_BORROWING_HISTORY', 'MY_FINE_VIEW', 'MY_FINE_PAYMENT', 'MY_WALLET', 'MY_DIGITAL_ID',
    'DIGITAL_LIBRARY_VIEW', 'AI_RECOMMENDATIONS'
  ]),
  guest: new Set([
    'PUBLIC_BOOK_SEARCH', 'PUBLIC_BOOK_VIEW', 'PUBLIC_CATEGORY_VIEW', 'PUBLIC_LIBRARY_INFO'
  ])
};

// Normalize role names to lowercase underscored format
function normalizeRole(role) {
  if (!role) return 'guest';
  return role.toLowerCase().trim();
}

// 1. Authenticate Token Middleware
function authenticate(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ code: 'UNAUTHORIZED', error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(401).json({ code: 'INVALID_TOKEN', error: 'Invalid or expired token' });
    }
    req.user = decoded;
    next();
  });
}

// 2. Tenant Isolation Guard
function requireTenant(req, res, next) {
  const headerTenant = req.headers['x-tenant-id'];
  const userTenantId = req.user?.tenant_id || req.user?.tenantId;

  if (req.user && normalizeRole(req.user.role) === 'super_admin') {
    req.tenantId = headerTenant || userTenantId || null;
    return next();
  }

  if (userTenantId) {
    if (headerTenant && headerTenant !== userTenantId) {
      return res.status(403).json({
        code: 'FORBIDDEN',
        message: 'Tenant access violation: Cross-tenant operation forbidden'
      });
    }
    req.tenantId = userTenantId;
  } else if (headerTenant) {
    req.tenantId = headerTenant;
  } else {
    return res.status(400).json({ code: 'BAD_REQUEST', error: 'Missing tenant identification' });
  }
  next();
}

// 3. Require Role Guard
function requireRole(...allowedRoles) {
  const normalizedAllowed = allowedRoles.map(r => normalizeRole(r));

  return (req, res, next) => {
    const userRole = req.user ? normalizeRole(req.user.role) : 'guest';

    if (!normalizedAllowed.includes(userRole)) {
      return res.status(403).json({
        code: 'FORBIDDEN',
        message: 'You do not have permission to perform this action.'
      });
    }
    next();
  };
}

// 4. Require Permission Guard
function requirePermission(...requiredPermissions) {
  return (req, res, next) => {
    const userRole = req.user ? normalizeRole(req.user.role) : 'guest';
    const grantedPermissions = ROLE_PERMISSIONS[userRole] || new Set();

    const hasPermission = requiredPermissions.some(perm => grantedPermissions.has(perm));

    if (!hasPermission) {
      return res.status(403).json({
        code: 'FORBIDDEN',
        message: 'You do not have permission to perform this action.'
      });
    }
    next();
  };
}

// Helper to determine minimum plan required for a feature flag
function getRequiredPlanForFeature(featureFlag) {
  if (PLAN_FEATURE_FLAGS.basic.has(featureFlag)) return 'BASIC';
  if (PLAN_FEATURE_FLAGS.standard.has(featureFlag)) return 'STANDARD';
  return 'PREMIUM';
}

// 5. Require Subscription Feature Flag Guard
function requireFeature(featureFlag) {
  return async (req, res, next) => {
    try {
      let tier = (req.user && (req.user.tier || req.user.subscription_tier)) ? (req.user.tier || req.user.subscription_tier).toLowerCase() : 'basic';

      // Super admin bypasses subscription feature limits
      if (req.user && normalizeRole(req.user.role) === 'super_admin') {
        return next();
      }

      // If tenantId is set, fetch latest tier directly from DB to prevent stale JWT claims
      const tenantId = req.tenantId || req.user?.tenant_id || req.user?.tenantId;
      if (tenantId) {
        const tenantRes = await pool.query('SELECT subscription_tier FROM tenants WHERE id = $1', [tenantId]);
        if (tenantRes.rows.length > 0 && tenantRes.rows[0].subscription_tier) {
          tier = tenantRes.rows[0].subscription_tier.toLowerCase();
        }
      }

      const enabledFeatures = PLAN_FEATURE_FLAGS[tier] || PLAN_FEATURE_FLAGS.basic;

      if (!enabledFeatures.has(featureFlag)) {
        const requiredPlan = getRequiredPlanForFeature(featureFlag);
        return res.status(403).json({
          code: 'FEATURE_NOT_AVAILABLE',
          message: 'This feature is not available on your current subscription plan.',
          requiredPlan
        });
      }

      next();
    } catch (err) {
      console.error('Feature check error:', err);
      res.status(500).json({ error: 'Internal server error checking feature flag' });
    }
  };
}

module.exports = {
  authenticate,
  requireTenant,
  requireRole,
  requirePermission,
  requireFeature,
  ROLE_PERMISSIONS,
  PLAN_FEATURE_FLAGS,
  getRequiredPlanForFeature,
  normalizeRole
};
