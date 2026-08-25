const pool = require('../db/pool');

// Fire-and-forget audit log write. Failures here should never break the
// actual user-facing action, so errors are logged but not thrown.
async function logAction({ tenantId, userId, action, resourceType, resourceId, details, ipAddress }) {
  try {
    await pool.query(
      `INSERT INTO audit_logs (tenant_id, user_id, action, resource_type, resource_id, details, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [tenantId, userId || null, action, resourceType, resourceId || null, details ? JSON.stringify(details) : null, ipAddress || null]
    );
  } catch (err) {
    console.error('Audit log write failed:', err);
  }
}

module.exports = { logAction };
