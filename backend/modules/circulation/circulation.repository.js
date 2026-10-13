const pool = require('../../db/pool');

/**
 * Circulation Repository
 * Single Responsibility: Pure database queries for the circulation domain.
 */
class CirculationRepository {
  async ensureFinePaymentsTable() {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS fine_payments (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
          circulation_id UUID REFERENCES circulation_records(id) ON DELETE CASCADE,
          member_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
          payment_type VARCHAR(50) NOT NULL DEFAULT 'fine_payment',
          payment_method VARCHAR(50) NOT NULL DEFAULT 'cash',
          status VARCHAR(30) NOT NULL DEFAULT 'paid',
          receipt_number VARCHAR(100),
          notes TEXT,
          created_by UUID REFERENCES users(id) ON DELETE SET NULL,
          created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_fine_payments_tenant_circ ON fine_payments(tenant_id, circulation_id);
        CREATE INDEX IF NOT EXISTS idx_fine_payments_tenant_member ON fine_payments(tenant_id, member_id);
        CREATE INDEX IF NOT EXISTS idx_fine_payments_created_at ON fine_payments(tenant_id, created_at DESC);
      `);
    } catch (err) {
      console.warn('fine_payments table check warning:', err.message);
    }
  }

  async getMyBorrowed(tenantId, userId) {
    const result = await pool.query(
      `SELECT cr.id, b.title AS "bookTitle", b.author AS "bookAuthor", bc.barcode,
              cr.issued_at::date AS "issueDate", cr.due_date AS "dueDate", cr.status,
              cr.fine_amount AS "fineAmount", cr.fine_paid AS "finePaid",
              cr.fine_type AS "fineType", cr.fine_status AS "fineStatus",
              cr.remarks, cr.damage_reason AS "damageReason"
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       WHERE cr.tenant_id = $1 AND cr.member_id = $2 AND cr.status IN ('issued', 'overdue')
       ORDER BY cr.due_date ASC`,
      [tenantId, userId]
    );
    return result.rows;
  }

  async getMyHistory(tenantId, userId) {
    const result = await pool.query(
      `SELECT cr.id, b.title AS "bookTitle", b.author AS "bookAuthor", bc.barcode,
              cr.issued_at::date AS "issueDate", cr.due_date AS "dueDate",
              cr.returned_at::date AS "returnDate", cr.status,
              cr.fine_amount AS "fineAmount", cr.fine_paid AS "finePaid",
              COALESCE(cr.waived_amount, 0) AS "waivedAmount",
              cr.fine_type AS "fineType", cr.fine_status AS "fineStatus",
              cr.remarks, cr.damage_reason AS "damageReason", cr.lost_at AS "lostAt"
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       WHERE cr.tenant_id = $1 AND cr.member_id = $2
       ORDER BY cr.issued_at DESC`,
      [tenantId, userId]
    );
    return result.rows;
  }

  async getMyFines(tenantId, userId) {
    const result = await pool.query(
      `SELECT cr.id, b.title AS "bookTitle", cr.due_date AS "dueDate",
              cr.returned_at::date AS "returnDate",
              cr.fine_amount AS "fineAmount", cr.fine_paid AS "finePaid",
              COALESCE(cr.waived_amount, 0) AS "waivedAmount",
              cr.fine_type AS "fineType", cr.fine_status AS "fineStatus",
              cr.remarks, cr.damage_reason AS "damageReason", cr.lost_at AS "lostAt",
              GREATEST(cr.fine_amount - cr.fine_paid - COALESCE(cr.waived_amount, 0), 0) AS "balance"
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       WHERE cr.tenant_id = $1 AND cr.member_id = $2 AND cr.fine_amount > 0
       ORDER BY cr.due_date DESC`,
      [tenantId, userId]
    );
    return result.rows;
  }

  async listCirculation(tenantId, branchId = null) {
    let whereClause = `WHERE cr.tenant_id = $1`;
    const params = [tenantId];
    if (branchId) {
      params.push(branchId);
      whereClause += ` AND (cr.branch_id = $2 OR cr.return_branch_id = $2)`;
    }

    const result = await pool.query(
      `SELECT
         cr.id, b.title AS "bookTitle", b.author AS "bookAuthor", bc.barcode, bc.condition AS "copyCondition", bc.status AS "copyStatus",
         COALESCE(bc.purchase_price, b.price, 500.00) AS "purchasePrice",
         u.full_name AS "memberName", cr.member_id AS "memberId",
         cr.issued_at::date AS "issueDate", cr.due_date AS "dueDate", cr.returned_at::date AS "returnDate",
         cr.lost_at::date AS "lostDate",
         cr.branch_id AS "branchId", cr.branch_id AS "issueBranchId", brIssue.name AS "issueBranchName",
         cr.return_branch_id AS "returnBranchId", brRet.name AS "returnBranchName",
         COALESCE(mp.fine_per_day, 2.00) AS "dailyFineRate",
         cr.fine_amount AS "fineAmount", cr.fine_paid AS "finePaid",
         COALESCE(cr.waived_amount, 0) AS "waivedAmount",
         cr.fine_type AS "fineType", cr.fine_status AS "fineStatus",
         cr.remarks, cr.damage_reason AS "damageReason",
         CASE
           WHEN cr.status = 'returned' OR cr.status = 'lost' THEN GREATEST(cr.fine_amount - cr.fine_paid - COALESCE(cr.waived_amount, 0), 0)
           WHEN cr.due_date < CURRENT_DATE THEN (CURRENT_DATE - cr.due_date) * COALESCE(mp.fine_per_day, 2.00)
           ELSE 0
         END AS "accruedFine",
         CASE
           WHEN cr.status = 'issued' AND cr.due_date < CURRENT_DATE THEN 'overdue'
           ELSE cr.status
         END AS status
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       JOIN users u ON u.id = cr.member_id
       LEFT JOIN branches brIssue ON brIssue.id = cr.branch_id
       LEFT JOIN branches brRet ON brRet.id = cr.return_branch_id
       LEFT JOIN membership_plans mp ON mp.id = u.membership_plan_id
       ${whereClause}
       ORDER BY cr.issued_at DESC`,
      params
    );
    return result.rows;
  }

  async getOverdue(tenantId, branchId = null) {
    let whereClause = `WHERE cr.tenant_id = $1 AND cr.status = 'issued' AND cr.due_date < CURRENT_DATE`;
    const params = [tenantId];
    if (branchId) {
      params.push(branchId);
      whereClause += ` AND cr.branch_id = $2`;
    }

    const result = await pool.query(
      `SELECT
         cr.id, b.title AS "bookTitle", b.author AS "bookAuthor", bc.barcode,
         COALESCE(bc.purchase_price, b.price, 500.00) AS "purchasePrice",
         u.full_name AS "memberName", u.email AS "memberEmail", u.phone_number AS "memberPhone",
         cr.member_id AS "memberId", cr.issued_at::date AS "issueDate",
         cr.due_date AS "dueDate",
         cr.branch_id AS "branchId", br.name AS "branchName",
         (CURRENT_DATE - cr.due_date) AS "overdueDays",
         (CURRENT_DATE - cr.due_date) * COALESCE(mp.fine_per_day, 2.00) AS "accruedFine",
         cr.fine_amount AS "fineAmount", cr.fine_paid AS "finePaid",
         COALESCE(cr.waived_amount, 0) AS "waivedAmount",
         cr.fine_type AS "fineType", cr.fine_status AS "fineStatus",
         'overdue' AS status
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       JOIN users u ON u.id = cr.member_id
       LEFT JOIN branches br ON br.id = cr.branch_id
       LEFT JOIN membership_plans mp ON mp.id = u.membership_plan_id
       ${whereClause}
       ORDER BY cr.due_date ASC`,
      params
    );
    return result.rows;
  }

  async getMemberCirculation(tenantId, memberId) {
    const result = await pool.query(
      `SELECT
         cr.id, b.title AS "bookTitle", b.author AS "bookAuthor", bc.barcode,
         cr.issued_at::date AS "issueDate", cr.due_date AS "dueDate",
         cr.returned_at::date AS "returnDate", cr.fine_amount AS "fineAmount",
         cr.fine_paid AS "finePaid", COALESCE(cr.waived_amount, 0) AS "waivedAmount",
         cr.fine_type AS "fineType", cr.fine_status AS "fineStatus",
         cr.remarks, cr.damage_reason AS "damageReason", cr.lost_at AS "lostAt",
         cr.status
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       WHERE cr.tenant_id = $1 AND cr.member_id = $2
       ORDER BY cr.issued_at DESC`,
      [tenantId, memberId]
    );
    return result.rows;
  }

  async getReturnDetails(tenantId, circulationId) {
    await this.ensureFinePaymentsTable();

    const recordRes = await pool.query(
      `SELECT
         cr.id, cr.tenant_id AS "tenantId", cr.branch_id AS "branchId", cr.copy_id AS "copyId",
         cr.member_id AS "memberId", cr.issued_by AS "issuedBy",
         cr.issued_at::date AS "issueDate", cr.due_date AS "dueDate",
         cr.returned_at::date AS "returnDate", cr.status,
         cr.fine_amount AS "fineAmount", cr.fine_paid AS "finePaid",
         COALESCE(cr.waived_amount, 0) AS "waivedAmount",
         cr.fine_type AS "fineType", cr.fine_status AS "fineStatus",
         cr.remarks, cr.damage_reason AS "damageReason",
         b.id AS "bookId", b.title AS "bookTitle", b.author AS "bookAuthor",
         b.price AS "bookPrice",
         bc.barcode, bc.rfid_tag_id AS "rfidTag",
         COALESCE(bc.purchase_price, b.price, 500.00) AS "purchasePrice",
         bc.condition AS "copyCondition", bc.status AS "copyStatus",
         u.full_name AS "memberName", u.email AS "memberEmail", u.id AS "memberUserId",
         COALESCE(mp.fine_per_day, 2.00) AS "finePerDay",
         COALESCE(mp.name, 'Standard Plan') AS "planName",
         br.name AS "branchName"
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       JOIN users u ON u.id = cr.member_id
       LEFT JOIN branches br ON br.id = cr.branch_id
       LEFT JOIN membership_plans mp ON mp.id = u.membership_plan_id
       WHERE cr.id = $1 AND cr.tenant_id = $2`,
      [circulationId, tenantId]
    );

    if (recordRes.rows.length === 0) return null;
    const record = recordRes.rows[0];

    const prevOutstandingRes = await pool.query(
      `SELECT COALESCE(SUM(GREATEST(cr.fine_amount - cr.fine_paid - COALESCE(cr.waived_amount, 0), 0)), 0) AS "previousOutstanding"
       FROM circulation_records cr
       WHERE cr.tenant_id = $1 AND cr.member_id = $2 AND cr.id != $3 AND (cr.fine_amount - cr.fine_paid - COALESCE(cr.waived_amount, 0)) > 0`,
      [tenantId, record.memberId, circulationId]
    );
    const previousOutstanding = parseFloat(prevOutstandingRes.rows[0]?.previousOutstanding || 0);

    const payments = await this.getPaymentHistory(tenantId, circulationId);

    return {
      record,
      previousOutstanding,
      payments
    };
  }

  async getPaymentHistory(tenantId, circulationId) {
    await this.ensureFinePaymentsTable();
    const result = await pool.query(
      `SELECT fp.id, fp.amount, fp.payment_type AS "paymentType", fp.payment_method AS "paymentMethod",
              fp.status, fp.receipt_number AS "receiptNumber", fp.notes,
              fp.created_at AS "createdAt", u.full_name AS "receivedBy"
       FROM fine_payments fp
       LEFT JOIN users u ON u.id = fp.created_by
       WHERE fp.tenant_id = $1 AND fp.circulation_id = $2
       ORDER BY fp.created_at ASC`,
      [tenantId, circulationId]
    );
    return result.rows;
  }

  async getMemberPaymentHistory(tenantId, memberId) {
    await this.ensureFinePaymentsTable();
    const result = await pool.query(
      `SELECT fp.id, fp.circulation_id AS "circulationId", fp.amount,
              fp.payment_type AS "paymentType", fp.payment_method AS "paymentMethod",
              fp.status, fp.receipt_number AS "receiptNumber", fp.notes,
              fp.created_at AS "createdAt", b.title AS "bookTitle"
       FROM fine_payments fp
       LEFT JOIN circulation_records cr ON cr.id = fp.circulation_id
       LEFT JOIN book_copies bc ON bc.id = cr.copy_id
       LEFT JOIN books b ON b.id = bc.book_id
       WHERE fp.tenant_id = $1 AND fp.member_id = $2
       ORDER BY fp.created_at DESC`,
      [tenantId, memberId]
    );
    return result.rows;
  }

  async getMemberPreviousOutstanding(tenantId, memberId, excludeCirculationId = null) {
    let query = `
      SELECT COALESCE(SUM(GREATEST(cr.fine_amount - cr.fine_paid - COALESCE(cr.waived_amount, 0), 0)), 0) AS "previousOutstanding"
      FROM circulation_records cr
      WHERE cr.tenant_id = $1 AND cr.member_id = $2 AND (cr.fine_amount - cr.fine_paid - COALESCE(cr.waived_amount, 0)) > 0
    `;
    const params = [tenantId, memberId];
    if (excludeCirculationId) {
      params.push(excludeCirculationId);
      query += ` AND cr.id != $3`;
    }
    const result = await pool.query(query, params);
    return parseFloat(result.rows[0]?.previousOutstanding || 0);
  }
}

module.exports = new CirculationRepository();
