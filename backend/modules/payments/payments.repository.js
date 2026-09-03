const pool = require('../../db/pool');

/**
 * Payments Repository
 * Single Responsibility: Database queries for tenant resolution, plans, cancel statuses, and receipts.
 */
class PaymentsRepository {
  async resolveTenantId(subdomain, fallback = true) {
    if (subdomain) {
      const tenantRes = await pool.query(
        `SELECT id FROM tenants WHERE (subdomain = $1 OR name ILIKE $1) AND is_active = true LIMIT 1`,
        [subdomain.toLowerCase().trim()]
      );
      if (tenantRes.rows.length) {
        return tenantRes.rows[0].id;
      }
    }

    if (fallback) {
      const fallbackTenant = await pool.query(
        `SELECT id FROM tenants WHERE is_active = true ORDER BY created_at ASC LIMIT 1`
      );
      return fallbackTenant.rows[0]?.id || null;
    }

    return null;
  }

  async getActivePlans(tenantId) {
    const plansRes = await pool.query(
      `SELECT id, tenant_id, name, description, monthly_fee AS price, billing_interval, currency,
              max_books_allowed, max_borrow_days, fine_per_day, features, is_active
       FROM membership_plans
       WHERE tenant_id = $1 AND is_active = true
       ORDER BY monthly_fee ASC`,
      [tenantId]
    );
    return plansRes.rows;
  }

  async cancelPendingPayment(paymentId, orderId) {
    await pool.query(
      `UPDATE payments SET status = 'CANCELLED', failure_reason = 'User cancelled at checkout', updated_at = NOW()
       WHERE (id::text = $1 OR gateway_order_id = $2) AND status = 'PENDING_PAYMENT'`,
      [paymentId || orderId, orderId || '']
    );
  }

  async getReceiptById(paymentId, isSuperAdmin, tenantId, userId, userRole) {
    const payRes = await pool.query(
      `SELECT p.*, u.full_name AS member_name, u.email AS member_email,
              t.name AS tenant_name, t.subdomain, mp.name AS plan_name
       FROM payments p
       JOIN users u ON u.id = p.user_id
       JOIN tenants t ON t.id = p.tenant_id
       LEFT JOIN membership_plans mp ON mp.id = p.plan_id
       WHERE p.id = $1 AND ($2::boolean = true OR p.tenant_id = $3) AND ($2::boolean = true OR p.user_id = $4 OR $5 = ANY(ARRAY['tenant_admin', 'librarian']))`,
      [paymentId, isSuperAdmin, tenantId, userId, userRole]
    );
    return payRes.rows[0] || null;
  }
}

module.exports = new PaymentsRepository();
