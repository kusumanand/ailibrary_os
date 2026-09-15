const pool = require('../../db/pool');

/**
 * Reservations Repository
 * Single Responsibility: Database queries and state updates for book reservations.
 */
class ReservationsRepository {
  async checkBookExists(bookId, tenantId) {
    const result = await pool.query(
      'SELECT id FROM books WHERE id = $1 AND tenant_id = $2 AND is_active = true',
      [bookId, tenantId]
    );
    return result.rows.length > 0;
  }

  async countAvailableCopies(bookId, tenantId, branchId = null) {
    let query = `SELECT COUNT(*) AS available FROM book_copies WHERE book_id = $1 AND tenant_id = $2 AND status = 'available'`;
    const params = [bookId, tenantId];
    if (branchId) {
      params.push(branchId);
      query += ` AND branch_id = $3`;
    }
    const result = await pool.query(query, params);
    return parseInt(result.rows[0].available, 10) || 0;
  }

  async hasPendingReservation(bookId, memberId, tenantId) {
    const result = await pool.query(
      `SELECT id FROM reservations WHERE book_id = $1 AND member_id = $2 AND tenant_id = $3 AND status = 'pending'`,
      [bookId, memberId, tenantId]
    );
    return result.rows.length > 0;
  }

  async createReservation(tenantId, bookId, memberId, pickupBranchId = null, copyId = null) {
    const result = await pool.query(
      `INSERT INTO reservations (tenant_id, book_id, member_id, pickup_branch_id, copy_id, status)
       VALUES ($1, $2, $3, $4, $5, 'pending')
       RETURNING id, book_id AS "bookId", member_id AS "memberId", pickup_branch_id AS "pickupBranchId", copy_id AS "copyId", status, created_at AS "createdAt"`,
      [tenantId, bookId, memberId, pickupBranchId || null, copyId || null]
    );
    return result.rows[0];
  }

  async getBookTitle(bookId) {
    const result = await pool.query('SELECT title FROM books WHERE id = $1', [bookId]).catch(() => ({ rows: [] }));
    return result.rows[0]?.title || null;
  }

  async listReservations(tenantId, memberId = null, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bId = isUuid ? branchId : null;

    const params = [tenantId];
    let memberFilter = '';
    if (memberId) {
      params.push(memberId);
      memberFilter = `AND r.member_id = $${params.length}`;
    }

    let branchFilter = '';
    if (bId) {
      params.push(bId);
      branchFilter = `AND (r.pickup_branch_id = $${params.length} OR EXISTS (SELECT 1 FROM book_copies bc WHERE bc.book_id = r.book_id AND bc.branch_id = $${params.length}))`;
    }

    const result = await pool.query(
      `SELECT r.id, r.status, r.created_at AS "createdAt", r.fulfilled_at AS "fulfilledAt",
              r.pickup_branch_id AS "pickupBranchId", brPick.name AS "pickupBranchName",
              r.copy_id AS "copyId",
              b.id AS "bookId", b.title AS "bookTitle", b.author AS "bookAuthor",
              u.id AS "memberId", u.full_name AS "memberName"
       FROM reservations r
       JOIN books b ON b.id = r.book_id
       JOIN users u ON u.id = r.member_id
       LEFT JOIN branches brPick ON brPick.id = r.pickup_branch_id
       WHERE r.tenant_id = $1 ${memberFilter} ${branchFilter}
       ORDER BY r.created_at DESC`,
      params
    );
    return result.rows;
  }

  async getReservationById(id, tenantId) {
    const result = await pool.query(
      'SELECT id, member_id, status FROM reservations WHERE id = $1 AND tenant_id = $2',
      [id, tenantId]
    );
    return result.rows[0] || null;
  }

  async updateReservationStatus(id, tenantId, status) {
    const isFulfilled = status === 'fulfilled';
    const result = await pool.query(
      `UPDATE reservations
       SET status = $1, fulfilled_at = CASE WHEN $2::boolean = true THEN CURRENT_TIMESTAMP ELSE fulfilled_at END
       WHERE id = $3 AND tenant_id = $4
       RETURNING id, status, fulfilled_at AS "fulfilledAt"`,
      [status, isFulfilled, id, tenantId]
    );
    return result.rows[0] || null;
  }

  async approveReservation(id, tenantId) {
    const result = await pool.query(
      `UPDATE reservations
       SET status = 'approved'
       WHERE id = $1 AND tenant_id = $2 AND status = 'pending'
       RETURNING id, status, member_id AS "memberId"`,
      [id, tenantId]
    );
    return result.rows[0] || null;
  }

  async rejectReservation(id, tenantId) {
    const result = await pool.query(
      `UPDATE reservations
       SET status = 'cancelled'
       WHERE id = $1 AND tenant_id = $2 AND status IN ('pending', 'approved')
       RETURNING id, status`,
      [id, tenantId]
    );
    return result.rows[0] || null;
  }

  async markReady(id, tenantId) {
    const result = await pool.query(
      `UPDATE reservations
       SET status = 'ready'
       WHERE id = $1 AND tenant_id = $2 AND status IN ('pending', 'approved')
       RETURNING id, status, member_id AS "memberId", book_id AS "bookId"`,
      [id, tenantId]
    );
    return result.rows[0] || null;
  }

  async createNotification(tenantId, recipientId, title, message) {
    await pool.query(
      `INSERT INTO notifications (tenant_id, recipient_id, title, message, type, category, priority)
       VALUES ($1, $2, $3, $4, 'reservation', 'circulation', 'high')`,
      [tenantId, recipientId, title, message]
    );
  }

  async fulfillReservation(id, tenantId) {
    const result = await pool.query(
      `UPDATE reservations
       SET status = 'fulfilled', fulfilled_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND tenant_id = $2 AND status IN ('pending', 'approved', 'ready')
       RETURNING id, status, fulfilled_at AS "fulfilledAt"`,
      [id, tenantId]
    );
    return result.rows[0] || null;
  }

  async getReservationForNotification(id, tenantId) {
    const resData = await pool.query(
      `SELECT r.id, r.member_id AS "memberId", b.title AS "bookTitle", u.email, u.full_name AS "memberName"
       FROM reservations r
       JOIN books b ON b.id = r.book_id
       JOIN users u ON u.id = r.member_id
       WHERE r.id = $1 AND r.tenant_id = $2`,
      [id, tenantId]
    );
    return resData.rows[0] || null;
  }
}

module.exports = new ReservationsRepository();
