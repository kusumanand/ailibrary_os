const pool = require('../db/pool');

// Fire-and-forget centralized audit log write.
// Failures here should never break the user-facing action.
async function logAction({ tenantId, branchId, userId, action, module, resourceType, resourceId, severity, status, details, ipAddress, userAgent }) {
  try {
    // Sanitize details: strictly exclude passwords, tokens, or payment credentials
    let sanitizedDetails = details;
    if (sanitizedDetails && typeof sanitizedDetails === 'object') {
      const copy = { ...sanitizedDetails };
      delete copy.password;
      delete copy.token;
      delete copy.accessToken;
      delete copy.refreshToken;
      delete copy.secret;
      delete copy.creditCard;
      sanitizedDetails = copy;
    }

    const mod = module || 'system';
    const sev = severity || 'INFO';
    const stat = status || 'success';
    const resType = resourceType || 'system';

    await pool.query(
      `INSERT INTO audit_logs (tenant_id, branch_id, user_id, action, module, resource_type, resource_id, severity, status, details, ip_address, user_agent)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [
        tenantId || null,
        branchId || null,
        userId || null,
        action,
        mod,
        resType,
        resourceId || null,
        sev,
        stat,
        sanitizedDetails ? JSON.stringify(sanitizedDetails) : null,
        ipAddress || null,
        userAgent || null
      ]
    );
  } catch (err) {
    console.error('Audit log write failed:', err);
  }
}

module.exports = { logAction };
