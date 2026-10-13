const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
const { JWT_SECRET } = require('./auth');
const { PLAN_FEATURE_FLAGS, getRequiredPlanForFeature } = require('../config/featureFlags');

// Standard Role Permissions Mapping
const ROLE_PERMISSIONS = {
  super_admin: new Set([
    'TENANT_MANAGEMENT', 'SUBSCRIPTION_MANAGEMENT', 'PLAN_MANAGEMENT', 'FEATURE_FLAG_MANAGEMENT',
    'PLATFORM_ANALYTICS', 'PLATFORM_AUDIT_LOGS', 'SYSTEM_MONITORING', 'SYSTEM_SETTINGS',
    'AUDIT_LOG_VIEW', 'SUBSCRIPTION_VIEW', 'SUBSCRIPTION_MANAGE'
  ]),
  tenant_admin: new Set([
    'BOOK_VIEW', 'BOOK_SEARCH', 'BOOK_CREATE', 'BOOK_UPDATE', 'BOOK_DELETE', 'BOOK_BULK_IMPORT', 'BOOK_BARCODE_SCAN', 'BOOK_RFID_SCAN',
    'BOOK_COPY_VIEW', 'BOOK_COPY_CREATE', 'BOOK_COPY_UPDATE',
    'MEMBER_VIEW', 'MEMBER_CREATE', 'MEMBER_UPDATE', 'MEMBER_DELETE', 'MEMBERSHIP_MANAGE', 'MEMBER_WALLET_MANAGE',
    'CIRCULATION_VIEW', 'BOOK_ISSUE', 'BOOK_RETURN', 'BOOK_RENEW', 'CIRCULATION_ISSUE', 'CIRCULATION_RETURN', 'CIRCULATION_RENEW',
    'RESERVATION_MANAGE', 'RESERVATION_VIEW', 'RESERVATION_APPROVE', 'RESERVATION_UPDATE',
    'FINE_VIEW', 'FINE_CONFIGURE', 'FINE_COLLECT', 'FINE_PARTIAL_PAYMENT',
    'STAFF_VIEW', 'STAFF_CREATE', 'STAFF_UPDATE', 'STAFF_DELETE', 'STAFF_SUSPEND', 'STAFF_PERMISSION_MANAGE',
    'REPORT_VIEW', 'REPORT_EXPORT', 'CUSTOM_REPORT_CREATE',
    'BRANCH_VIEW', 'BRANCH_CREATE', 'BRANCH_UPDATE', 'BRANCH_DELETE',
    'SHELF_VIEW', 'SHELF_CREATE', 'SHELF_UPDATE', 'SHELF_DELETE',
    'VENDOR_VIEW', 'VENDOR_MANAGE', 'PURCHASE_ORDER_MANAGE', 'BUDGET_MANAGE',
    'DIGITAL_LIBRARY_VIEW', 'EBOOK_MANAGE', 'DRM_MANAGE', 'DIGITAL_BOOK_CREATE', 'DIGITAL_BOOK_UPDATE', 'DIGITAL_BOOK_DELETE', 'DIGITAL_LICENSE_CREATE',
    'AI_INSIGHTS_VIEW', 'AI_RECOMMENDATIONS', 'AI_DEMAND_FORECAST', 'AI_DEAD_STOCK', 'READING_ANALYTICS', 'CITATION_GENERATE',
    'SUBSCRIPTION_VIEW', 'SUBSCRIPTION_MANAGE', 'TENANT_SETTINGS_VIEW', 'TENANT_SETTINGS_MANAGE', 'AUDIT_LOG_VIEW',
    'DASHBOARD_VIEW', 'INVENTORY_VIEW', 'INVENTORY_UPDATE', 'NOTIFICATION_VIEW', 'AUDIT_VIEW_LIMITED',
    'GUEST_VIEW', 'GUEST_CREATE', 'GUEST_UPDATE', 'GUEST_BLOCK', 'GUEST_ARCHIVE', 'GUEST_CONVERT_MEMBER',
    'GUEST_VISIT_VIEW', 'GUEST_VISIT_CREATE', 'GUEST_VISIT_UPDATE', 'GUEST_REQUEST_VIEW', 'GUEST_REQUEST_MANAGE',
    'GUEST_ENQUIRY_VIEW', 'GUEST_ENQUIRY_MANAGE', 'GUEST_EVENT_VIEW', 'GUEST_EVENT_MANAGE', 'GUEST_REPORT_VIEW',
    'GUEST_EXPORT', 'GUEST_ACTIVITY_VIEW', 'GUEST_NOTES_MANAGE', 'GUEST_COMMUNICATION_SEND', 'GUEST_MANAGE'
  ]),
  librarian: new Set([
    'BOOK_VIEW', 'BOOK_SEARCH', 'BOOK_CREATE', 'BOOK_UPDATE', 'BOOK_BARCODE_SCAN', 'BOOK_RFID_SCAN',
    'BOOK_COPY_VIEW', 'BOOK_COPY_CREATE', 'BOOK_COPY_UPDATE',
    'MEMBER_VIEW', 'MEMBER_CREATE', 'MEMBER_UPDATE', 'MEMBER_WALLET_MANAGE',
    'CIRCULATION_VIEW', 'BOOK_ISSUE', 'BOOK_RETURN', 'BOOK_RENEW', 'CIRCULATION_ISSUE', 'CIRCULATION_RETURN', 'CIRCULATION_RENEW',
    'RESERVATION_MANAGE', 'RESERVATION_VIEW', 'RESERVATION_APPROVE', 'RESERVATION_UPDATE',
    'FINE_VIEW', 'FINE_COLLECT', 'FINE_PARTIAL_PAYMENT',
    'REPORT_VIEW', 'REPORT_EXPORT',
    'BRANCH_VIEW', 'SHELF_VIEW', 'SHELF_CREATE', 'SHELF_UPDATE', 'VENDOR_VIEW', 'DIGITAL_LIBRARY_VIEW', 'EBOOK_MANAGE', 'DRM_MANAGE', 'DIGITAL_BOOK_CREATE', 'DIGITAL_BOOK_UPDATE', 'DIGITAL_BOOK_DELETE', 'DIGITAL_LICENSE_CREATE', 'AI_INSIGHTS_VIEW', 'AI_RECOMMENDATIONS', 'CITATION_GENERATE',
    'DASHBOARD_VIEW', 'INVENTORY_VIEW', 'INVENTORY_UPDATE', 'NOTIFICATION_VIEW', 'AUDIT_VIEW_LIMITED',
    'GUEST_VIEW', 'GUEST_CREATE', 'GUEST_UPDATE', 'GUEST_CONVERT_MEMBER',
    'GUEST_VISIT_VIEW', 'GUEST_VISIT_CREATE', 'GUEST_VISIT_UPDATE', 'GUEST_REQUEST_VIEW', 'GUEST_REQUEST_MANAGE',
    'GUEST_ENQUIRY_VIEW', 'GUEST_ENQUIRY_MANAGE', 'GUEST_EVENT_VIEW', 'GUEST_EVENT_MANAGE', 'GUEST_REPORT_VIEW',
    'GUEST_ACTIVITY_VIEW', 'GUEST_NOTES_MANAGE', 'GUEST_COMMUNICATION_SEND', 'GUEST_MANAGE'
  ]),
  assistant_librarian: new Set([
    'BOOK_VIEW', 'BOOK_SEARCH', 'BOOK_BARCODE_SCAN', 'BOOK_COPY_VIEW', 'BOOK_COPY_UPDATE',
    'MEMBER_VIEW',
    'CIRCULATION_VIEW', 'BOOK_ISSUE', 'BOOK_RETURN', 'BOOK_RENEW', 'CIRCULATION_ISSUE', 'CIRCULATION_RETURN', 'CIRCULATION_RENEW',
    'RESERVATION_VIEW', 'RESERVATION_UPDATE', 'DASHBOARD_VIEW', 'INVENTORY_VIEW', 'INVENTORY_UPDATE', 'NOTIFICATION_VIEW',
    'FINE_VIEW', 'FINE_COLLECT', 'REPORT_VIEW', 'BRANCH_VIEW', 'SHELF_VIEW',
    'AI_INSIGHTS_VIEW', 'AI_RECOMMENDATIONS', 'CITATION_GENERATE',
    'GUEST_VIEW', 'GUEST_CREATE', 'GUEST_VISIT_VIEW', 'GUEST_VISIT_CREATE', 'GUEST_VISIT_UPDATE',
    'GUEST_REQUEST_VIEW', 'GUEST_REQUEST_MANAGE', 'GUEST_ENQUIRY_VIEW', 'GUEST_ENQUIRY_MANAGE', 'GUEST_MANAGE'
  ]),
  member: new Set([
    'BOOK_VIEW', 'BOOK_SEARCH', 'BOOK_RESERVE', 'BOOK_RENEW',
    'MY_PROFILE', 'MY_BORROWED_BOOKS', 'MY_BORROWING_HISTORY', 'MY_FINE_VIEW', 'MY_FINE_PAYMENT', 'MY_WALLET', 'MY_DIGITAL_ID',
    'DIGITAL_LIBRARY_VIEW', 'AI_RECOMMENDATIONS', 'RESEARCH_WORKSPACE_VIEW', 'COMMUNITY_VIEW', 'CITATION_GENERATE'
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
  const token = (authHeader && authHeader.split(' ')[1]) || req.query.token;

  if (!token) {
    return res.status(401).json({ code: 'UNAUTHORIZED', error: 'Please log in to continue.' });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(401).json({ code: 'INVALID_TOKEN', error: 'Your session has expired. Please log in again.' });
    }
    req.user = decoded;
    req.branchId = decoded.branch_id || decoded.branchId || null;
    next();
  });
}

// 2. Tenant & Branch Isolation Guard
async function requireTenant(req, res, next) {
  const headerTenant = req.headers?.['x-tenant-id'];
  const userTenantId = req.user?.tenant_id || req.user?.tenantId;
  const userRole = req.user ? normalizeRole(req.user.role) : 'guest';
  const isSuperAdmin = userRole === 'super_admin';
  const isBranchScopedStaff = ['librarian', 'assistant_librarian'].includes(userRole);
  const isMember = userRole === 'member';
  const isBranchScoped = isBranchScopedStaff || isMember;

  const rawBranch = req.headers?.['x-branch-id'] || req.query?.branchId || (req.body && req.body.branchId);
  const parsedBranch = (rawBranch && rawBranch !== 'all' && rawBranch !== 'undefined' && rawBranch !== 'null') ? rawBranch : null;

  // Member, Librarian & Assistant Librarian branch lockdown
  if (isBranchScoped) {
    let assignedBranchId = req.user?.branchId || req.user?.branch_id || null;
    if (!assignedBranchId && (req.user?.userId || req.user?.id)) {
      try {
        const userRes = await pool.query('SELECT branch_id FROM users WHERE id = $1', [req.user.userId || req.user.id]);
        if (userRes.rows.length > 0 && userRes.rows[0].branch_id) {
          assignedBranchId = userRes.rows[0].branch_id;
          if (req.user) req.user.branchId = assignedBranchId;
        }
      } catch (err) {
        console.error('Error resolving user branchId in requireTenant:', err);
      }
    }

    if (rawBranch && rawBranch !== 'undefined' && rawBranch !== 'null') {
      if (assignedBranchId && rawBranch !== assignedBranchId) {
        return res.status(403).json({
          code: 'FORBIDDEN_BRANCH_ACCESS',
          error: 'You do not have permission to access branches other than your assigned branch.'
        });
      }
    }
    req.branchId = assignedBranchId;
  } else {
    req.branchId = parsedBranch;
  }

  if (isSuperAdmin) {
    req.tenantId = headerTenant || userTenantId || null;
    return next();
  }

  if (userTenantId) {
    if (headerTenant && headerTenant !== userTenantId) {
      return res.status(403).json({
        code: 'FORBIDDEN',
        message: 'You do not have permission to access another library\'s data.'
      });
    }
    req.tenantId = userTenantId;

    if (req.branchId) {
      const isUuid = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(req.branchId);
      if (!isUuid) {
        req.branchId = null;
      } else {
        try {
          const branchCheck = await pool.query(
            'SELECT id FROM branches WHERE id = $1 AND tenant_id = $2',
            [req.branchId, userTenantId]
          );
          if (branchCheck.rows.length === 0) {
            return res.status(403).json({
              code: 'FORBIDDEN_BRANCH_ACCESS',
              error: 'The requested branch does not exist or does not belong to your organization.'
            });
          }
        } catch (dbErr) {
          console.error('Branch verification error in requireTenant:', dbErr);
        }
      }
    }

    return next();
  }

  return res.status(403).json({
    code: 'FORBIDDEN',
    error: 'Library workspace ID is missing. Please log in again.'
  });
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
  return async (req, res, next) => {
    const userRole = req.user ? normalizeRole(req.user.role) : 'guest';
    const tenantId = req.tenantId || req.user?.tenant_id || req.user?.tenantId;

    let grantedPermissions = ROLE_PERMISSIONS[userRole] || new Set();

    // Check if tenant has customized permissions for this role
    if (tenantId && ['librarian', 'assistant_librarian', 'tenant_admin'].includes(userRole)) {
      try {
        const customRes = await pool.query(
          `SELECT permission_id FROM tenant_role_permissions WHERE tenant_id = $1 AND role = $2`,
          [tenantId, userRole]
        );
        if (customRes.rows.length > 0) {
          if (userRole === 'tenant_admin') {
            grantedPermissions = new Set([...(ROLE_PERMISSIONS[userRole] || []), ...customRes.rows.map(r => r.permission_id)]);
          } else {
            grantedPermissions = new Set(customRes.rows.map(r => r.permission_id));
          }
        }
      } catch (err) {
        // Fallback to static permissions if table query fails
      }
    }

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
        try {
          const tenantRes = await pool.query('SELECT subscription_tier FROM tenants WHERE id = $1', [tenantId]);
          if (tenantRes.rows.length > 0 && tenantRes.rows[0].subscription_tier) {
            tier = tenantRes.rows[0].subscription_tier.toLowerCase();
          }
        } catch (dbErr) {
          console.warn('Feature check DB lookup fallback to token tier:', dbErr.message);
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
