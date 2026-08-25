const express = require('express');
const pool = require('../db/pool');
const { authenticate, requireTenant, requirePermission, ROLE_PERMISSIONS, normalizeRole } = require('../middleware/rbac');

const router = express.Router();

router.use(authenticate, requireTenant);

// GET /api/audit-logs — list recent audit log entries.
// Tenant-scoped users (and super_admin impersonating a tenant via
// x-tenant-id) see that tenant's logs. Super_admin with no tenant header
// gets a platform-wide view instead of the tenant filter, which would
// otherwise match zero rows (tenant_id = NULL never matches in SQL).
router.get('/', requirePermission('AUDIT_LOG_VIEW'), async (req, res) => {
  const isPlatformWide = normalizeRole(req.user.role) === 'super_admin' && !req.tenantId;

  if (isPlatformWide && !ROLE_PERMISSIONS[normalizeRole(req.user.role)].has('PLATFORM_AUDIT_LOGS')) {
    return res.status(403).json({ error: 'Missing required permission: PLATFORM_AUDIT_LOGS' });
  }

  try {
    const result = await pool.query(
      `SELECT al.id, COALESCE(u.full_name, 'System') AS "user", al.action,
              COALESCE(al.resource_id, al.resource_type) AS resource,
              al.ip_address AS ip, al.timestamp AS time,
              t.name AS "tenantName"
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.user_id
       LEFT JOIN tenants t ON t.id = al.tenant_id
       ${isPlatformWide ? '' : 'WHERE al.tenant_id = $1'}
       ORDER BY al.timestamp DESC
       LIMIT 100`,
      isPlatformWide ? [] : [req.tenantId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('List audit logs error:', err);
    res.status(500).json({ error: 'Internal server error while listing audit logs' });
  }
});

module.exports = router;
