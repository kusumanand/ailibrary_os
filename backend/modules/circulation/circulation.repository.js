const pool = require('../../db/pool');

/**
 * Circulation Repository
 * Single Responsibility: Pure database queries for the circulation domain.
 */
class CirculationRepository {
  async getMyBorrowed(tenantId, userId) {
    const result = await pool.query(
      `SELECT cr.id, b.title AS "bookTitle", b.author AS "bookAuthor", bc.barcode,
              cr.issued_at::date AS "issueDate", cr.due_date AS "dueDate", cr.status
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
              cr.returned_at::date AS "returnDate", cr.status, cr.fine_amount AS "fineAmount"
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
              cr.fine_amount AS "fineAmount", cr.fine_paid AS "finePaid",
              GREATEST(cr.fine_amount - cr.fine_paid, 0) AS "balance"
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
         cr.id, b.title AS "bookTitle", bc.barcode, u.full_name AS "memberName",
         cr.member_id AS "memberId", cr.issued_at::date AS "issueDate",
         cr.due_date AS "dueDate", cr.returned_at::date AS "returnDate",
         cr.branch_id AS "branchId", cr.branch_id AS "issueBranchId", brIssue.name AS "issueBranchName",
         cr.return_branch_id AS "returnBranchId", brRet.name AS "returnBranchName",
         COALESCE(mp.fine_per_day, 2.00) AS "dailyFineRate",
         CASE
           WHEN cr.status = 'returned' THEN GREATEST(cr.fine_amount - cr.fine_paid, 0)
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
         u.full_name AS "memberName", u.email AS "memberEmail", u.phone_number AS "memberPhone",
         cr.member_id AS "memberId", cr.issued_at::date AS "issueDate",
         cr.due_date AS "dueDate",
         cr.branch_id AS "branchId", br.name AS "branchName",
         (CURRENT_DATE - cr.due_date) AS "overdueDays",
         (CURRENT_DATE - cr.due_date) * COALESCE(mp.fine_per_day, 2.00) AS "accruedFine",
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
         cr.id, b.title AS "bookTitle", bc.barcode,
         cr.issued_at::date AS "issueDate", cr.due_date AS "dueDate",
         cr.returned_at::date AS "returnDate", cr.fine_amount AS "fineAmount",
         cr.fine_paid AS "finePaid", cr.status
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       WHERE cr.tenant_id = $1 AND cr.member_id = $2
       ORDER BY cr.issued_at DESC`,
      [tenantId, memberId]
    );
    return result.rows;
  }
}

module.exports = new CirculationRepository();
