const pool = require('../../db/pool');

/**
 * Public Domain Helpers
 * Single Responsibility: Securely resolve tenant context from headers or subdomain.
 */
async function resolveTenant(req) {
  const headerTenant = req.headers['x-tenant-id'];
  const subdomain = req.query.subdomain;

  if (headerTenant) {
    const res = await pool.query(
      `SELECT id, name, subdomain, subscription_tier FROM tenants WHERE id = $1 AND is_active = true`,
      [headerTenant]
    );
    if (res.rows.length > 0) return res.rows[0];
    return null;
  }

  if (subdomain) {
    const res = await pool.query(
      `SELECT id, name, subdomain, subscription_tier FROM tenants WHERE subdomain = $1 AND is_active = true`,
      [subdomain]
    );
    if (res.rows.length > 0) return res.rows[0];
    return null;
  }

  // Fallback to the primary active tenant when neither header nor subdomain is passed
  const defaultRes = await pool.query(
    `SELECT id, name, subdomain, subscription_tier FROM tenants WHERE is_active = true ORDER BY created_at ASC LIMIT 1`
  );
  if (defaultRes.rows.length > 0) return defaultRes.rows[0];

  return null;
}

module.exports = {
  resolveTenant
};
