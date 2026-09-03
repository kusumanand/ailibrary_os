const pool = require('../../db/pool');

/**
 * Membership Plans Repository
 * Single Responsibility: Database queries for membership plan definitions and enrollment metrics.
 */
class MembershipPlansRepository {
  async listPlans(tenantId) {
    const result = await pool.query(
      `SELECT mp.id, mp.name, mp.max_books_allowed AS "maxBooksAllowed",
              mp.max_borrow_days AS "maxBorrowDays", mp.fine_per_day::float AS "finePerDay",
              mp.monthly_fee::float AS "monthlyFee", mp.created_at AS "createdAt",
              (SELECT COUNT(*) FROM users u WHERE u.membership_plan_id = mp.id AND u.is_active = true) AS "memberCount"
       FROM membership_plans mp
       WHERE mp.tenant_id = $1
       ORDER BY mp.created_at ASC`,
      [tenantId]
    );
    return result.rows;
  }

  async getPlanById(id, tenantId) {
    const result = await pool.query(
      `SELECT id, name, max_books_allowed AS "maxBooksAllowed",
              max_borrow_days AS "maxBorrowDays", fine_per_day::float AS "finePerDay",
              monthly_fee::float AS "monthlyFee", created_at AS "createdAt"
       FROM membership_plans
       WHERE id = $1 AND tenant_id = $2`,
      [id, tenantId]
    );
    return result.rows[0] || null;
  }

  async createPlan(tenantId, { name, maxBooksAllowed, maxBorrowDays, finePerDay, monthlyFee }) {
    const result = await pool.query(
      `INSERT INTO membership_plans (tenant_id, name, max_books_allowed, max_borrow_days, fine_per_day, monthly_fee)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, max_books_allowed AS "maxBooksAllowed",
                 max_borrow_days AS "maxBorrowDays", fine_per_day::float AS "finePerDay",
                 monthly_fee::float AS "monthlyFee", created_at AS "createdAt"`,
      [
        tenantId,
        name.trim(),
        parseInt(maxBooksAllowed, 10) || 3,
        parseInt(maxBorrowDays, 10) || 14,
        parseFloat(finePerDay) || 2.00,
        parseFloat(monthlyFee) || 0.00
      ]
    );
    return result.rows[0];
  }

  async updatePlan(id, tenantId, { name, maxBooksAllowed, maxBorrowDays, finePerDay, monthlyFee }) {
    const result = await pool.query(
      `UPDATE membership_plans
       SET name = COALESCE($1, name),
           max_books_allowed = COALESCE($2, max_books_allowed),
           max_borrow_days = COALESCE($3, max_borrow_days),
           fine_per_day = COALESCE($4, fine_per_day),
           monthly_fee = COALESCE($5, monthly_fee)
       WHERE id = $6 AND tenant_id = $7
       RETURNING id, name, max_books_allowed AS "maxBooksAllowed",
                 max_borrow_days AS "maxBorrowDays", fine_per_day::float AS "finePerDay",
                 monthly_fee::float AS "monthlyFee"`,
      [
        name ? name.trim() : null,
        maxBooksAllowed ? parseInt(maxBooksAllowed, 10) : null,
        maxBorrowDays ? parseInt(maxBorrowDays, 10) : null,
        finePerDay !== undefined ? parseFloat(finePerDay) : null,
        monthlyFee !== undefined ? parseFloat(monthlyFee) : null,
        id,
        tenantId
      ]
    );
    return result.rows[0] || null;
  }

  async deletePlan(id, tenantId) {
    const result = await pool.query(
      `DELETE FROM membership_plans WHERE id = $1 AND tenant_id = $2 RETURNING id, name`,
      [id, tenantId]
    );
    return result.rows[0] || null;
  }
}

module.exports = new MembershipPlansRepository();
