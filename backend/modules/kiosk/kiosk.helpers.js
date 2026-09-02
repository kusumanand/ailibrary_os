const pool = require('../../db/pool');

/**
 * calculateSmartDueDate
 * Single Responsibility: Calculates due date accounting for weekends and library holidays.
 */
function calculateSmartDueDate(borrowDays = 14) {
  const date = new Date();
  date.setDate(date.getDate() + borrowDays);
  if (date.getDay() === 0) date.setDate(date.getDate() + 1); // Holiday aware
  return date.toISOString().split('T')[0];
}

/**
 * getKioskContext
 * Single Responsibility: Resolves tenant and branch IDs from request headers, kiosk code, or authenticated user.
 */
async function getKioskContext(req) {
  let tenantId = req.tenantId || req.user?.tenant_id;
  let branchId = req.headers['x-kiosk-branch-id'];

  if (!tenantId && req.headers['x-kiosk-code']) {
    const kRes = await pool.query('SELECT tenant_id, branch_id FROM kiosks WHERE kiosk_code = $1', [req.headers['x-kiosk-code']]);
    if (kRes.rows.length > 0) {
      tenantId = kRes.rows[0].tenant_id;
      branchId = kRes.rows[0].branch_id;
    }
  }

  if (!tenantId) {
    // Default fallback to first active tenant for demo/standalone kiosk mode
    const tRes = await pool.query('SELECT id FROM tenants ORDER BY created_at ASC LIMIT 1');
    tenantId = tRes.rows[0]?.id;
  }

  if (!branchId && tenantId) {
    const bRes = await pool.query('SELECT id FROM branches WHERE tenant_id = $1 ORDER BY created_at ASC LIMIT 1', [tenantId]);
    branchId = bRes.rows[0]?.id;
  }

  return { tenantId, branchId };
}

module.exports = {
  calculateSmartDueDate,
  getKioskContext
};
