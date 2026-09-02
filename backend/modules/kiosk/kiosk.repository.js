const pool = require('../../db/pool');

/**
 * KioskRepository
 * Single Responsibility: Pure database queries for kiosk module.
 */
class KioskRepository {
  async getBranchInfo(branchId, tenantId) {
    const res = await pool.query(
      `SELECT br.id, br.name AS "branchName", br.code AS "branchCode", t.name AS "tenantName"
       FROM branches br
       JOIN tenants t ON t.id = br.tenant_id
       WHERE br.id = $1 AND br.tenant_id = $2`,
      [branchId, tenantId]
    );
    return res.rows[0] || null;
  }

  async findMemberForIdentification(searchKey, tenantId) {
    const res = await pool.query(
      `SELECT u.id, u.full_name AS "name", u.email, u.role, u.is_active AS "isActive",
              mp.name AS "planName", COALESCE(mp.max_books_allowed, 5) AS "maxBorrowBooks",
              COALESCE(mp.max_borrow_days, 14) AS "maxBorrowDays",
              (SELECT COUNT(*) FROM circulation_records cr WHERE cr.member_id = u.id AND cr.tenant_id = $1 AND cr.status IN ('issued', 'overdue')) AS "currentlyIssued",
              (SELECT COALESCE(SUM(fine_amount), 0) FROM circulation_records cr WHERE cr.member_id = u.id AND cr.tenant_id = $1 AND cr.fine_amount > 0 AND cr.status != 'returned') AS "pendingFine"
       FROM users u
       LEFT JOIN membership_plans mp ON mp.id = u.membership_plan_id
       WHERE u.tenant_id = $1 AND (u.id::text = $2 OR u.email ILIKE $2 OR u.full_name ILIKE $2)`,
      [tenantId, searchKey]
    );
    return res.rows[0] || null;
  }

  async findCopyByBarcodeWithLocation(barcode, tenantId) {
    const res = await pool.query(
      `SELECT bc.id AS "copyId", bc.barcode, bc.rfid_tag_id AS "rfidTag", bc.condition, bc.status,
              b.id AS "bookId", b.isbn, b.title AS "bookTitle", b.author AS "bookAuthor", b.publisher, b.category,
              br.id AS "branchId", br.name AS "branchName", br.code AS "branchCode",
              s.id AS "shelfId", s.name AS "shelfName", s.code AS "shelfCode", s.floor, s.section, s.rack_number AS "rackNumber",
              CASE
                WHEN s.id IS NOT NULL THEN br.name || ' → ' || s.floor || ' → ' || s.section || ' → Rack ' || s.rack_number || ' → Shelf ' || s.name || ' (' || s.code || ')'
                ELSE br.name || ' → General Rack'
              END AS "locationPath",
              cr.id AS "activeLoanId", cr.issued_at::date AS "issuedDate", cr.due_date AS "dueDate", cr.member_id AS "borrowerId",
              u.full_name AS "borrowerName"
       FROM book_copies bc
       JOIN books b ON b.id = bc.book_id
       JOIN branches br ON br.id = bc.branch_id
       LEFT JOIN shelves s ON s.id = bc.shelf_id
       LEFT JOIN circulation_records cr ON cr.copy_id = bc.id AND cr.status IN ('issued', 'overdue')
       LEFT JOIN users u ON u.id = cr.member_id
       WHERE bc.tenant_id = $1 AND (bc.barcode = $2 OR bc.rfid_tag_id = $2)`,
      [tenantId, barcode]
    );
    return res.rows[0] || null;
  }

  async findMemberForIssue(client, memberId, tenantId) {
    const res = await client.query(
      `SELECT u.id, u.full_name AS "name", u.is_active, COALESCE(mp.max_books_allowed, 5) AS "maxBorrowBooks",
              (SELECT COUNT(*) FROM circulation_records cr WHERE cr.member_id = u.id AND cr.tenant_id = $1 AND cr.status IN ('issued', 'overdue')) AS "currentlyIssued"
       FROM users u
       LEFT JOIN membership_plans mp ON mp.id = u.membership_plan_id
       WHERE u.id = $1 AND u.tenant_id = $2`,
      [memberId, tenantId]
    );
    return res.rows[0] || null;
  }

  async findCopyForUpdate(client, barcode, tenantId) {
    const res = await client.query(
      `SELECT bc.id, bc.barcode, bc.branch_id, bc.status, b.title AS "bookTitle", b.author AS "bookAuthor"
       FROM book_copies bc
       JOIN books b ON b.id = bc.book_id
       WHERE bc.tenant_id = $1 AND bc.barcode = $2
       FOR UPDATE OF bc`,
      [tenantId, barcode]
    );
    return res.rows[0] || null;
  }

  async insertCirculationRecord(client, { tenantId, branchId, copyId, memberId, issuedBy, dueDate, staffOverrideBy }) {
    const res = await client.query(
      `INSERT INTO circulation_records (tenant_id, branch_id, copy_id, member_id, issued_by, due_date, status, staff_override_by)
       VALUES ($1, $2, $3, $4, $5, $6, 'issued', $7)
       RETURNING id, issued_at::date AS "issueDate", due_date AS "dueDate"`,
      [tenantId, branchId, copyId, memberId, issuedBy, dueDate, staffOverrideBy]
    );
    return res.rows[0];
  }

  async updateCopyStatus(client, copyId, status) {
    return client.query(`UPDATE book_copies SET status = $1 WHERE id = $2`, [status, copyId]);
  }

  async dispatchIssueNotification({ tenantId, memberId, dueDate, issuedCount }) {
    try {
      await pool.query(
        `INSERT INTO notifications (tenant_id, user_id, title, message, type, channel)
         VALUES ($1, $2, $3, $4, 'circulation', 'in_app')`,
        [
          tenantId,
          memberId,
          'Book Checkout Receipt',
          `You have successfully issued ${issuedCount} book(s) at the Self-Service Kiosk. Due date: ${dueDate}.`
        ]
      );
    } catch (nErr) {
      console.error('Issue notification dispatch error:', nErr);
    }
  }

  async findCopyForReturn(client, barcode, tenantId) {
    const res = await client.query(
      `SELECT bc.id AS "copyId", bc.barcode, bc.status, b.title AS "bookTitle", b.author AS "bookAuthor",
              cr.id AS "circulationId", cr.member_id AS "memberId", cr.issued_at::date AS "issueDate", cr.due_date AS "dueDate",
              u.full_name AS "memberName"
       FROM book_copies bc
       JOIN books b ON b.id = bc.book_id
       LEFT JOIN circulation_records cr ON cr.copy_id = bc.id AND cr.status IN ('issued', 'overdue')
       LEFT JOIN users u ON u.id = cr.member_id
       WHERE bc.tenant_id = $1 AND bc.barcode = $2
       FOR UPDATE OF bc`,
      [tenantId, barcode]
    );
    return res.rows[0] || null;
  }

  async closeCirculationRecord(client, { fineAmount, circulationId, tenantId }) {
    return client.query(
      `UPDATE circulation_records
       SET returned_at = CURRENT_TIMESTAMP, status = 'returned', fine_amount = $1
       WHERE id = $2 AND tenant_id = $3`,
      [fineAmount, circulationId, tenantId]
    );
  }

  async updateCopyReturnStatus(client, { status, condition, copyId }) {
    return client.query(
      `UPDATE book_copies SET status = $1, condition = COALESCE($2, condition) WHERE id = $3`,
      [status, condition || 'good', copyId]
    );
  }

  async dispatchReturnNotification({ tenantId, memberName, bookTitle, fineAmount }) {
    try {
      await pool.query(
        `INSERT INTO notifications (tenant_id, user_id, title, message, type, channel)
         SELECT $1, u.id, $2, $3, 'circulation', 'in_app'
         FROM users u WHERE u.tenant_id = $1 AND u.full_name = $4 LIMIT 1`,
        [
          tenantId,
          'Book Return Confirmation',
          `Book "${bookTitle}" has been returned. ${fineAmount > 0 ? `Outstanding fine: ₹${fineAmount}` : 'Thank you!'}`,
          memberName
        ]
      );
    } catch (nErr) {
      console.error('Return notification dispatch error:', nErr);
    }
  }

  async findActiveLoanForRenew(barcode, memberId, tenantId) {
    const res = await pool.query(
      `SELECT cr.id, cr.due_date, bc.id AS "copyId", b.title AS "bookTitle"
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       WHERE cr.tenant_id = $1 AND cr.member_id = $2 AND bc.barcode = $3 AND cr.status IN ('issued', 'overdue')`,
      [tenantId, memberId, barcode]
    );
    return res.rows[0] || null;
  }

  async updateLoanDueDate(loanId, newDueDate, tenantId) {
    return pool.query(
      `UPDATE circulation_records SET due_date = $1, status = 'issued' WHERE id = $2 AND tenant_id = $3`,
      [newDueDate, loanId, tenantId]
    );
  }

  async getMemberActiveLoans(memberId, tenantId) {
    const res = await pool.query(
      `SELECT cr.id, b.title AS "bookTitle", b.author AS "bookAuthor", bc.barcode,
              cr.issued_at::date AS "issueDate", cr.due_date AS "dueDate", cr.status,
              s.name AS "shelfName", s.code AS "shelfCode", br.name AS "branchName"
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       JOIN branches br ON br.id = cr.branch_id
       LEFT JOIN shelves s ON s.id = bc.shelf_id
       WHERE cr.tenant_id = $1 AND cr.member_id = $2 AND cr.status IN ('issued', 'overdue')
       ORDER BY cr.due_date ASC`,
      [tenantId, memberId]
    );
    return res.rows;
  }

  async searchCatalogFast(search, tenantId) {
    let whereClause = `WHERE b.tenant_id = $1 AND b.is_active = true`;
    const queryParams = [tenantId];

    if (search) {
      queryParams.push(`%${search}%`);
      whereClause += ` AND (b.title ILIKE $2 OR b.author ILIKE $2 OR b.isbn ILIKE $2 OR b.category ILIKE $2 OR b.subject ILIKE $2)`;
    }

    const res = await pool.query(
      `SELECT b.id, b.isbn, b.title, b.author, b.publisher, b.category, b.description,
              (SELECT COUNT(*) FROM book_copies bc WHERE bc.book_id = b.id AND bc.tenant_id = $1) AS "totalCopies",
              (SELECT COUNT(*) FROM book_copies bc WHERE bc.book_id = b.id AND bc.tenant_id = $1 AND bc.status = 'available') AS "availableCopies"
       FROM books b
       ${whereClause}
       ORDER BY b.title ASC
       LIMIT 30`,
      queryParams
    );

    return res.rows.map(row => ({
      ...row,
      totalCopies: parseInt(row.totalCopies, 10) || 0,
      availableCopies: parseInt(row.availableCopies, 10) || 0,
      isAvailable: (parseInt(row.availableCopies, 10) || 0) > 0
    }));
  }

  async findStaffForOverride(email, tenantId) {
    const res = await pool.query(
      `SELECT id, full_name AS "name", email, password_hash, role
       FROM users
       WHERE email = $1 AND tenant_id = $2 AND role IN ('tenant_admin', 'librarian', 'assistant_librarian') AND is_active = true`,
      [email, tenantId]
    );
    return res.rows[0] || null;
  }
}

module.exports = new KioskRepository();
