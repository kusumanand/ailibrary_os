const pool = require('../../db/pool');

/**
 * Members Repository
 * Single Responsibility: Pure database queries for the members domain.
 */
class MembersRepository {
  async getDashboardMetrics(tenantId) {
    const statsRes = await pool.query(
      `SELECT
         COUNT(*) AS "totalMembers",
         COUNT(*) FILTER (WHERE u.is_active = true AND (u.card_status IS NULL OR u.card_status = 'active')) AS "activeMembers",
         COUNT(*) FILTER (WHERE u.is_active = false) AS "inactiveMembers",
         COUNT(*) FILTER (WHERE u.membership_expiry BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '15 days')) AS "expiringSoon",
         COUNT(*) FILTER (WHERE u.card_status IN ('blocked', 'suspended')) AS "suspendedMembers",
         COUNT(*) FILTER (WHERE u.created_at >= DATE_TRUNC('month', CURRENT_DATE)) AS "newThisMonth",
         (SELECT COUNT(DISTINCT cr.member_id) FROM circulation_records cr WHERE cr.tenant_id = $1 AND cr.fine_amount > 0 AND cr.status != 'returned') AS "membersWithFines"
       FROM users u
       WHERE u.tenant_id = $1 AND u.role = 'member'`,
      [tenantId]
    );

    const row = statsRes.rows[0] || {};
    return {
      totalMembers: parseInt(row.totalMembers, 10) || 0,
      activeMembers: parseInt(row.activeMembers, 10) || 0,
      inactiveMembers: parseInt(row.inactiveMembers, 10) || 0,
      expiringSoon: parseInt(row.expiringSoon, 10) || 0,
      suspendedMembers: parseInt(row.suspendedMembers, 10) || 0,
      newThisMonth: parseInt(row.newThisMonth, 10) || 0,
      membersWithFines: parseInt(row.membersWithFines, 10) || 0
    };
  }

  async getMyProfile(tenantId, userId) {
    const result = await pool.query(
      `SELECT u.id, u.full_name AS "name", u.email, u.phone_number AS "phone", u.wallet_balance AS "walletBalance",
              u.membership_expiry AS "expiryDate", u.qr_code_id AS "qrCodeId", u.card_number AS "cardNumber",
              u.card_barcode AS "cardBarcode", u.card_status AS "cardStatus",
              mp.name AS "membershipPlan", mp.max_books_allowed AS "allowedBooks"
       FROM users u
       LEFT JOIN membership_plans mp ON mp.id = u.membership_plan_id
       WHERE u.id = $1 AND u.tenant_id = $2`,
      [userId, tenantId]
    );
    return result.rows[0] || null;
  }

  async getExportRows(tenantId) {
    const result = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.phone_number, COALESCE(u.card_number, '') AS card_number, COALESCE(u.card_barcode, '') AS card_barcode,
              COALESCE(mp.name, 'Standard') AS plan_name, COALESCE(br.name, 'Main') AS branch_name, u.is_active, u.card_status, u.membership_expiry, u.created_at
       FROM users u
       LEFT JOIN membership_plans mp ON mp.id = u.membership_plan_id
       LEFT JOIN branches br ON br.id = u.branch_id
       WHERE u.tenant_id = $1 AND u.role = 'member'
       ORDER BY u.created_at DESC`,
      [tenantId]
    );
    return result.rows;
  }

  async findMembers(tenantId, { search, statusFilter, planFilter, branchFilter, page = 1, limit = 20 }) {
    const offset = (page - 1) * limit;
    let whereConditions = [`u.tenant_id = $1`, `u.role = 'member'`];
    const queryParams = [tenantId];
    let paramIndex = 2;

    if (search) {
      whereConditions.push(`(u.full_name ILIKE $${paramIndex} OR u.email ILIKE $${paramIndex} OR u.phone_number ILIKE $${paramIndex} OR u.id::text ILIKE $${paramIndex} OR u.card_number ILIKE $${paramIndex} OR u.card_barcode ILIKE $${paramIndex})`);
      queryParams.push(`%${search}%`);
      paramIndex++;
    }

    if (statusFilter) {
      if (statusFilter === 'active') {
        whereConditions.push(`u.is_active = true AND (u.card_status IS NULL OR u.card_status = 'active')`);
      } else if (statusFilter === 'inactive') {
        whereConditions.push(`u.is_active = false`);
      } else if (statusFilter === 'suspended') {
        whereConditions.push(`u.card_status IN ('blocked', 'suspended')`);
      } else if (statusFilter === 'expiring_soon') {
        whereConditions.push(`u.membership_expiry BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '15 days')`);
      }
    }

    if (planFilter) {
      whereConditions.push(`u.membership_plan_id = $${paramIndex}`);
      queryParams.push(planFilter);
      paramIndex++;
    }

    if (branchFilter) {
      whereConditions.push(`u.branch_id = $${paramIndex}`);
      queryParams.push(branchFilter);
      paramIndex++;
    }

    const whereClause = whereConditions.join(' AND ');

    const countRes = await pool.query(`SELECT COUNT(*) AS total FROM users u WHERE ${whereClause}`, queryParams);
    const total = parseInt(countRes.rows[0].total, 10) || 0;

    queryParams.push(limit, offset);
    const dataRes = await pool.query(
      `SELECT
         u.id, u.full_name AS "name", u.email, u.phone_number AS "phone", u.wallet_balance AS "walletBalance",
         u.membership_expiry AS "expiryDate", u.qr_code_id AS "qrCodeId", u.card_number AS "cardNumber",
         u.card_barcode AS "cardBarcode", u.card_status AS "cardStatus", u.is_active AS "isActive",
         u.created_at AS "createdAt",
         mp.id AS "membershipPlanId", mp.name AS "membershipPlan", mp.max_books_allowed AS "allowedBooks",
         br.id AS "branchId", br.name AS "branchName",
         (SELECT COUNT(*) FROM circulation_records cr WHERE cr.member_id = u.id AND cr.tenant_id = $1 AND cr.status IN ('issued', 'overdue')) AS "currentBorrowed",
         (SELECT COALESCE(SUM(cr.fine_amount), 0) FROM circulation_records cr WHERE cr.member_id = u.id AND cr.tenant_id = $1 AND cr.fine_amount > 0 AND cr.status != 'returned') AS "pendingFine"
       FROM users u
       LEFT JOIN membership_plans mp ON mp.id = u.membership_plan_id
       LEFT JOIN branches br ON br.id = u.branch_id
       WHERE ${whereClause}
       ORDER BY u.created_at DESC
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      queryParams
    );

    return {
      data: dataRes.rows,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1
      }
    };
  }

  async findMemberDetail(tenantId, memberId) {
    const userRes = await pool.query(
      `SELECT u.id, u.full_name AS "name", u.email, u.phone_number AS "phone",
              u.wallet_balance AS "walletBalance", u.wallet_balance,
              u.membership_expiry AS "expiryDate", u.qr_code_id AS "qrCodeId", u.card_number AS "cardNumber",
              u.card_barcode AS "cardBarcode", u.card_status AS "cardStatus", u.card_issued_at AS "cardIssuedAt",
              u.address, u.city, u.state, u.pincode, u.date_of_birth AS "dateOfBirth",
              u.suspension_reason AS "suspensionReason", u.is_active AS "isActive", u.created_at AS "joinedDate",
              mp.id AS "membershipPlanId", mp.name AS "membershipPlan", mp.max_books_allowed AS "allowedBooks", mp.max_borrow_days AS "maxBorrowDays",
              br.id AS "branchId", br.name AS "branchName"
       FROM users u
       LEFT JOIN membership_plans mp ON mp.id = u.membership_plan_id
       LEFT JOIN branches br ON br.id = u.branch_id
       WHERE u.id = $1 AND u.tenant_id = $2 AND u.role = 'member'`,
      [memberId, tenantId]
    );

    if (userRes.rows.length === 0) return null;
    const member = userRes.rows[0];

    const [loansRes, historyRes, notesRes, cardsRes] = await Promise.all([
      pool.query(
        `SELECT cr.id, b.title AS "bookTitle", b.author AS "bookAuthor", bc.barcode,
                cr.issued_at::date AS "issueDate", cr.due_date AS "dueDate", cr.status, cr.fine_amount AS "fine",
                s.name AS "shelfName", br.name AS "branchName"
         FROM circulation_records cr
         JOIN book_copies bc ON bc.id = cr.copy_id
         JOIN books b ON b.id = bc.book_id
         JOIN branches br ON br.id = cr.branch_id
         LEFT JOIN shelves s ON s.id = bc.shelf_id
         WHERE cr.tenant_id = $1 AND cr.member_id = $2 AND cr.status IN ('issued', 'overdue')
         ORDER BY cr.due_date ASC`,
        [tenantId, memberId]
      ),
      pool.query(
        `SELECT cr.id, b.title AS "bookTitle", bc.barcode, cr.issued_at::date AS "issueDate", cr.due_date AS "dueDate",
                cr.returned_at::date AS "returnDate", cr.status, cr.fine_amount AS "fine"
         FROM circulation_records cr
         JOIN book_copies bc ON bc.id = cr.copy_id
         JOIN books b ON b.id = bc.book_id
         WHERE cr.tenant_id = $1 AND cr.member_id = $2 AND cr.status = 'returned'
         ORDER BY cr.returned_at DESC
         LIMIT 30`,
        [tenantId, memberId]
      ),
      pool.query(
        `SELECT mn.id, mn.note, mn.created_at AS "createdAt", u.full_name AS "authorName"
         FROM member_notes mn
         LEFT JOIN users u ON u.id = mn.author_id
         WHERE mn.tenant_id = $1 AND mn.member_id = $2
         ORDER BY mn.created_at DESC`,
        [tenantId, memberId]
      ),
      pool.query(
        `SELECT id, card_number AS "cardNumber", card_barcode AS "cardBarcode", reason, issued_at AS "issuedAt", deactivated_at AS "deactivatedAt"
         FROM member_card_history
         WHERE tenant_id = $1 AND member_id = $2
         ORDER BY issued_at DESC`,
        [tenantId, memberId]
      )
    ]);

    return {
      ...member,
      activeLoans: loansRes.rows,
      borrowingHistory: historyRes.rows,
      notes: notesRes.rows,
      cardHistory: cardsRes.rows
    };
  }

  async insertMember(tenantId, data) {
    const result = await pool.query(
      `INSERT INTO users (
         tenant_id, branch_id, email, password_hash, full_name, phone_number,
         role, membership_plan_id, membership_expiry, qr_code_id, card_number, card_barcode,
         address, city, state, pincode, date_of_birth
       ) VALUES ($1, $2, $3, $4, $5, $6, 'member', $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
       RETURNING id, full_name AS "name", email, phone_number AS "phone", card_number AS "cardNumber", card_barcode AS "cardBarcode", wallet_balance AS "walletBalance", membership_expiry AS "expiryDate"`,
      [
        tenantId, data.branchId || null, data.email, data.passwordHash, data.name, data.phone || null,
        data.membershipPlanId || null, data.expiryDate, data.qrCodeId, data.cardNumber, data.cardBarcode,
        data.address || null, data.city || null, data.state || null, data.pincode || null, data.dateOfBirth || null
      ]
    );
    return result.rows[0];
  }

  async updateMemberProfile(tenantId, memberId, data) {
    const result = await pool.query(
      `UPDATE users
       SET full_name = $1, email = $2, phone_number = $3, membership_plan_id = $4, branch_id = $5,
           address = $6, city = $7, state = $8, pincode = $9, date_of_birth = $10, membership_expiry = $11
       WHERE id = $12 AND tenant_id = $13 AND role = 'member'
       RETURNING id, full_name AS "name", email, phone_number AS "phone", card_number AS "cardNumber", card_barcode AS "cardBarcode"`,
      [
        data.name, data.email, data.phone || null, data.membershipPlanId || null, data.branchId || null,
        data.address || null, data.city || null, data.state || null, data.pincode || null, data.dateOfBirth || null,
        data.expiryDate || null, memberId, tenantId
      ]
    );
    return result.rows[0] || null;
  }

  async renewMembership(tenantId, memberId, expiryDate) {
    const result = await pool.query(
      `UPDATE users
       SET membership_expiry = $1, is_active = true, card_status = 'active'
       WHERE id = $2 AND tenant_id = $3 AND role = 'member'
       RETURNING id, full_name AS "name", membership_expiry AS "expiryDate"`,
      [expiryDate, memberId, tenantId]
    );
    return result.rows[0] || null;
  }

  async changeMemberStatus(tenantId, memberId, { isActive, cardStatus, reason, suspendedBy }) {
    const result = await pool.query(
      `UPDATE users
       SET is_active = $1, card_status = $2, suspension_reason = $3, suspended_by = $4
       WHERE id = $5 AND tenant_id = $6 AND role = 'member'
       RETURNING id, full_name AS "name", is_active AS "isActive", card_status AS "cardStatus", suspension_reason AS "suspensionReason"`,
      [isActive, cardStatus, reason, suspendedBy, memberId, tenantId]
    );
    return result.rows[0] || null;
  }

  async addNote(tenantId, memberId, authorId, note) {
    const result = await pool.query(
      `INSERT INTO member_notes (tenant_id, member_id, author_id, note)
       VALUES ($1, $2, $3, $4)
       RETURNING id, note, created_at AS "createdAt"`,
      [tenantId, memberId, authorId, note]
    );
    return result.rows[0];
  }

  async checkActiveLoans(tenantId, memberId) {
    const activeLoans = await pool.query(
      `SELECT COUNT(*) AS count FROM circulation_records
       WHERE member_id = $1 AND tenant_id = $2 AND status IN ('issued', 'overdue')`,
      [memberId, tenantId]
    );
    return parseInt(activeLoans.rows[0].count, 10) > 0;
  }

  async deactivateMember(tenantId, memberId) {
    const result = await pool.query(
      `UPDATE users SET is_active = false, card_status = 'inactive' WHERE id = $1 AND tenant_id = $2 AND role = 'member' RETURNING id`,
      [memberId, tenantId]
    );
    return result.rows[0] || null;
  }
}

module.exports = new MembersRepository();
