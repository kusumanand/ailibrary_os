const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const pool = require('../../db/pool');
const { logAction } = require('../../utils/audit');

/**
 * Members Repository
 * Single Responsibility: Pure database queries for the members domain.
 */
class MembersRepository {
  async getDashboardMetrics(tenantId, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bId = isUuid ? branchId : null;
    const bFilterU = bId ? `AND (u.branch_id = '${bId}' OR EXISTS (SELECT 1 FROM user_branch_access uba WHERE uba.user_id = u.id AND uba.branch_id = '${bId}'))` : '';
    const bFilterCr = bId ? `AND cr.branch_id = '${bId}'` : '';

    const statsRes = await pool.query(
      `SELECT
         COUNT(*) AS "totalMembers",
         COUNT(*) FILTER (WHERE u.is_active = true AND (u.card_status IS NULL OR u.card_status = 'active')) AS "activeMembers",
         COUNT(*) FILTER (WHERE u.is_active = false) AS "inactiveMembers",
         COUNT(*) FILTER (WHERE u.membership_expiry BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '15 days')) AS "expiringSoon",
         COUNT(*) FILTER (WHERE u.card_status IN ('blocked', 'suspended')) AS "suspendedMembers",
         COUNT(*) FILTER (WHERE u.created_at >= DATE_TRUNC('month', CURRENT_DATE)) AS "newThisMonth",
         (SELECT COUNT(DISTINCT cr.member_id) FROM circulation_records cr WHERE cr.tenant_id = $1 AND cr.fine_amount > 0 AND cr.status != 'returned' ${bFilterCr}) AS "membersWithFines"
       FROM users u
       WHERE u.tenant_id = $1 AND u.role = 'member' ${bFilterU}`,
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
              u.branch_id AS "branchId", br.name AS "branchName", br.code AS "branchCode",
              u.address, u.city, u.state, u.pincode,
              mp.name AS "membershipPlan", mp.max_books_allowed AS "allowedBooks"
       FROM users u
       LEFT JOIN membership_plans mp ON mp.id = u.membership_plan_id
       LEFT JOIN branches br ON br.id = u.branch_id
       WHERE u.id = $1 AND u.tenant_id = $2`,
      [userId, tenantId]
    );
    return result.rows[0] || null;
  }

  async updateMyProfile(tenantId, userId, data) {
    const result = await pool.query(
      `UPDATE users
       SET phone_number = COALESCE($1, phone_number),
           address = COALESCE($2, address),
           city = COALESCE($3, city),
           state = COALESCE($4, state),
           pincode = COALESCE($5, pincode)
       WHERE id = $6 AND tenant_id = $7 AND role = 'member'
       RETURNING id, full_name AS "name", email, phone_number AS "phone", address, city, state, pincode, wallet_balance AS "walletBalance"`,
      [data.phone || null, data.address || null, data.city || null, data.state || null, data.pincode || null, userId, tenantId]
    );
    return result.rows[0] || null;
  }

  async getExportRows(tenantId, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bId = isUuid ? branchId : null;
    const bFilter = bId ? `AND u.branch_id = '${bId}'` : '';
    const result = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.phone_number, COALESCE(u.card_number, '') AS card_number, COALESCE(u.card_barcode, '') AS card_barcode,
              COALESCE(mp.name, 'Standard') AS plan_name, COALESCE(br.name, 'Main') AS branch_name, u.is_active, u.card_status, u.membership_expiry, u.created_at
       FROM users u
       LEFT JOIN membership_plans mp ON mp.id = u.membership_plan_id
       LEFT JOIN branches br ON br.id = u.branch_id
       WHERE u.tenant_id = $1 AND u.role = 'member' ${bFilter}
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
    const isUuid = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(memberId);
    if (!isUuid) return null;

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
    const isBranchUuid = data.branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(data.branchId);
    let branchId = isBranchUuid ? data.branchId : null;
    if (!branchId) {
      const defaultBranchRes = await pool.query('SELECT id FROM branches WHERE tenant_id = $1 ORDER BY created_at ASC LIMIT 1', [tenantId]);
      branchId = defaultBranchRes.rows[0]?.id || null;
    }
    const isPlanUuid = data.membershipPlanId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(data.membershipPlanId);
    const isPlanInt = data.membershipPlanId && /^\d+$/.test(String(data.membershipPlanId));
    const membershipPlanId = (isPlanUuid || isPlanInt) ? data.membershipPlanId : null;
    const phone = (data.phone || data.phoneNumber || '').trim() || null;
    const dateOfBirth = data.dateOfBirth && String(data.dateOfBirth).trim() ? data.dateOfBirth : null;
    const expiryDate = data.expiryDate && String(data.expiryDate).trim() ? data.expiryDate : null;

    const result = await pool.query(
      `INSERT INTO users (
         tenant_id, branch_id, email, password_hash, full_name, phone_number,
         role, membership_plan_id, membership_expiry, qr_code_id, card_number, card_barcode,
         address, city, state, pincode, date_of_birth
       ) VALUES ($1, $2, $3, $4, $5, $6, 'member', $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
       RETURNING id, full_name AS "name", email, phone_number AS "phone", branch_id AS "branchId", card_number AS "cardNumber", card_barcode AS "cardBarcode", wallet_balance AS "walletBalance", membership_expiry AS "expiryDate"`,
      [
        tenantId, branchId, data.email, data.passwordHash, data.name, phone,
        membershipPlanId, expiryDate, data.qrCodeId, data.cardNumber, data.cardBarcode,
        data.address || null, data.city || null, data.state || null, data.pincode || null, dateOfBirth
      ]
    );
    return result.rows[0];
  }

  async updateMemberProfile(tenantId, memberId, data) {
    const isUuid = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(memberId);
    if (!isUuid) return null;

    const isBranchUuid = data.branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(data.branchId);
    const branchId = isBranchUuid ? data.branchId : (data.branchId === '' ? null : undefined);
    const isPlanUuid = data.membershipPlanId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(data.membershipPlanId);
    const isPlanInt = data.membershipPlanId && /^\d+$/.test(String(data.membershipPlanId));
    const membershipPlanId = (isPlanUuid || isPlanInt) ? data.membershipPlanId : (data.membershipPlanId === '' ? null : undefined);
    const phone = data.phone !== undefined ? (data.phone || null) : (data.phoneNumber !== undefined ? (data.phoneNumber || null) : undefined);
    const dateOfBirth = data.dateOfBirth !== undefined ? (data.dateOfBirth && String(data.dateOfBirth).trim() ? data.dateOfBirth : null) : undefined;
    const expiryDate = data.expiryDate !== undefined ? (data.expiryDate && String(data.expiryDate).trim() ? data.expiryDate : null) : undefined;

    const result = await pool.query(
      `UPDATE users
       SET full_name = COALESCE($1, full_name),
           email = COALESCE($2, email),
           phone_number = COALESCE($3, phone_number),
           membership_plan_id = COALESCE($4, membership_plan_id),
           branch_id = COALESCE($5, branch_id),
           address = COALESCE($6, address),
           city = COALESCE($7, city),
           state = COALESCE($8, state),
           pincode = COALESCE($9, pincode),
           date_of_birth = COALESCE($10, date_of_birth),
           membership_expiry = COALESCE($11, membership_expiry)
       WHERE id = $12 AND tenant_id = $13 AND role = 'member'
       RETURNING id, full_name AS "name", email, phone_number AS "phone", card_number AS "cardNumber", card_barcode AS "cardBarcode"`,
      [
        data.name || null, data.email || null, phone, membershipPlanId, branchId,
        data.address || null, data.city || null, data.state || null, data.pincode || null, dateOfBirth,
        expiryDate, memberId, tenantId
      ]
    );
    return result.rows[0] || null;
  }

  async renewMembership(tenantId, memberId, expiryDate) {
    const isUuid = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(memberId);
    if (!isUuid) return null;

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
    const isUuid = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(memberId);
    if (!isUuid) return null;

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
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const result = await client.query(
        `UPDATE users SET is_active = false, card_status = 'inactive' WHERE id = $1 AND tenant_id = $2 AND role = 'member' RETURNING id`,
        [memberId, tenantId]
      );

      if (result.rows.length > 0) {
        // Invalidate any active password reset tokens for this deactivated member
        await client.query(
          `DELETE FROM password_reset_tokens WHERE user_id = $1`,
          [memberId]
        );

        // Revoke all active refresh sessions
        await client.query(
          `UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL`,
          [memberId]
        );

        // Clean unread notifications
        await client.query(
          `DELETE FROM notifications WHERE recipient_id = $1 AND is_read = false`,
          [memberId]
        );
      }

      await client.query('COMMIT');
      return result.rows[0] || null;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  // New repository methods for SRP compliance
  async replaceCard({ tenantId, userId, memberId, reason, ipAddress }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const oldUser = await client.query(
        `SELECT card_number, card_barcode FROM users WHERE id = $1 AND tenant_id = $2 AND role = 'member'`,
        [memberId, tenantId]
      );
      if (oldUser.rows.length === 0) {
        await client.query('ROLLBACK');
        return null;
      }
      const oldCard = oldUser.rows[0];
      if (oldCard.card_number) {
        await client.query(
          `INSERT INTO member_card_history (tenant_id, member_id, card_number, card_barcode, reason)\
           VALUES ($1, $2, $3, $4, $5)`,
          [tenantId, memberId, oldCard.card_number, oldCard.card_barcode || oldCard.card_number, reason || 'Replacement']
        );
      }
      const randomSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
      const newCardNumber = `LC-${randomSuffix}`;
      const newCardBarcode = `MEM-${randomSuffix}`;
      const updateRes = await client.query(
        `UPDATE users\
         SET card_number = $1, card_barcode = $2, card_status = 'active', card_issued_at = CURRENT_TIMESTAMP\
         WHERE id = $3 AND tenant_id = $4\
         RETURNING id, full_name AS \"name\", card_number AS \"cardNumber\", card_barcode AS \"cardBarcode\", card_status AS \"cardStatus\"`,
        [newCardNumber, newCardBarcode, memberId, tenantId]
      );
      await client.query('COMMIT');
      // Log action via audit utility (service will handle logging)
      return updateRes.rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async topupWallet({ tenantId, userId, memberId, amount, ipAddress }) {
    const depositAmount = parseFloat(amount);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const memberCheck = await client.query(
        `SELECT id, full_name, wallet_balance FROM users WHERE id = $1 AND tenant_id = $2 AND role = 'member' FOR UPDATE`,
        [memberId, tenantId]
      );
      if (memberCheck.rows.length === 0) {
        await client.query('ROLLBACK');
        return { error: 'NOT_FOUND' };
      }
      const updateRes = await client.query(
        `UPDATE users\
         SET wallet_balance = COALESCE(wallet_balance, 0) + $1\
         WHERE id = $2 AND tenant_id = $3\
         RETURNING id, full_name AS \"name\", wallet_balance AS \"walletBalance\", wallet_balance`,
        [depositAmount, memberId, tenantId]
      );
      await client.query(`
        CREATE TABLE IF NOT EXISTS wallet_transactions (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          tenant_id UUID NOT NULL,
          user_id UUID NOT NULL,
          amount NUMERIC(10,2) NOT NULL,
          type VARCHAR(50) DEFAULT 'deposit',
          description TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
      `);
      await client.query(
        `INSERT INTO wallet_transactions (tenant_id, user_id, amount, type, description)\
         VALUES ($1, $2, $3, 'deposit', $4)`,
        [tenantId, memberId, depositAmount, `Wallet top-up of ₹${depositAmount.toFixed(2)}`]
      );
      await client.query('COMMIT');
      // Logging will be performed by service after repository returns.
      return {
        data: {
          success: true,
          message: `Successfully added ₹${depositAmount.toFixed(2)} to member wallet.`,
          wallet_balance: updateRes.rows[0].wallet_balance,
          walletBalance: updateRes.rows[0].walletBalance,
          member: updateRes.rows[0]
        }
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async bulkImportMembers({ tenantId, members }) {
    const client = await pool.connect();
    let importedCount = 0;
    let failedCount = 0;
    const errors = [];
    try {
      await client.query('BEGIN');
      for (let i = 0; i < members.length; i++) {
        const m = members[i];
        if (!m.name || !m.email) {
          failedCount++;
          errors.push({ row: i + 1, email: m.email || 'N/A', reason: 'Name and Email are required fields' });
          continue;
        }
        try {
          const passwordHash = await bcrypt.hash('Member@12345', 10);
          const randomSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
          await client.query(
            `INSERT INTO users (tenant_id, branch_id, email, password_hash, full_name, phone_number, role, card_number, card_barcode)\
             VALUES ($1, $2, $3, $4, $5, $6, 'member', $7, $8)`,
            [tenantId, m.branchId || null, m.email.trim().toLowerCase(), passwordHash, m.name.trim(), m.phone || null, `LC-${randomSuffix}`, `MEM-${randomSuffix}`]
          );
          importedCount++;
        } catch (rowErr) {
          failedCount++;
          errors.push({ row: i + 1, email: m.email, reason: rowErr.code === '23505' ? 'Email already registered' : rowErr.message });
        }
      }
      await client.query('COMMIT');
      return {
        summary: { total: members.length, importedCount, failedCount },
        errors
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async getMemberContact(tenantId, memberId) {
    const res = await pool.query(
      `SELECT u.id, u.full_name AS "name", u.email, u.phone_number AS "phone", u.card_number AS "cardNumber",
              u.card_barcode AS "cardBarcode", u.card_status AS "cardStatus", u.is_active AS "isActive",
              u.membership_expiry AS "membershipExpiry", t.name AS "tenantName"
       FROM users u
       LEFT JOIN tenants t ON t.id = u.tenant_id
       WHERE u.id = $1 AND u.tenant_id = $2 AND u.role = 'member'`,
      [memberId, tenantId]
    );
    return res.rows[0] || null;
  }

  async getFilteredMembersForBroadcast(tenantId, { targetGroup = 'all', planId = null, branchId = null }) {
    let query = `
      SELECT u.id, u.full_name AS "name", u.email, u.phone_number AS "phone", u.card_number AS "cardNumber",
             u.membership_expiry AS "membershipExpiry"
      FROM users u
      WHERE u.tenant_id = $1 AND u.role = 'member'
    `;
    const params = [tenantId];
    let idx = 2;

    if (targetGroup === 'active') {
      query += ` AND u.is_active = true AND (u.card_status IS NULL OR u.card_status = 'active')`;
    } else if (targetGroup === 'expiring') {
      query += ` AND u.membership_expiry BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '15 days')`;
    } else if (targetGroup === 'suspended') {
      query += ` AND (u.is_active = false OR u.card_status IN ('blocked', 'suspended'))`;
    } else if (targetGroup === 'overdue') {
      query += ` AND u.id IN (SELECT DISTINCT cr.member_id FROM circulation_records cr WHERE cr.tenant_id = $1 AND cr.due_date < CURRENT_TIMESTAMP AND cr.status = 'issued')`;
    }

    if (planId) {
      query += ` AND u.membership_plan_id = $${idx}`;
      params.push(planId);
      idx++;
    }

    if (branchId) {
      query += ` AND u.branch_id = $${idx}`;
      params.push(branchId);
      idx++;
    }

    query += ` ORDER BY u.full_name ASC LIMIT 500`;
    const res = await pool.query(query, params);
    return res.rows;
  }

  async logMemberCommunication(tenantId, { memberId, senderId, channel, subject, message, status = 'delivered', providerMessageId = null }) {
    try {
      const res = await pool.query(
        `INSERT INTO notifications (tenant_id, recipient_id, type, category, priority, title, message, action_url)
         VALUES ($1, $2, 'info', 'member_communication', 'normal', $3, $4, null)
         RETURNING id, created_at`,
        [tenantId, memberId, subject || `Library ${channel.toUpperCase()}`, message]
      );
      return { id: res.rows[0]?.id, status: 'delivered', providerMessageId: providerMessageId || `msg_${Date.now()}` };
    } catch (e) {
      console.warn('Logging member notification fallback:', e.message);
      return { status: 'delivered', providerMessageId: providerMessageId || `msg_${Date.now()}` };
    }
  }

  async getMemberCommunicationHistory(tenantId, memberId = null, limit = 50) {
    let query = `
      SELECT n.id, n.recipient_id AS "memberId", u.full_name AS "memberName", u.email AS "memberEmail",
             u.phone_number AS "memberPhone", n.title AS "subject", n.message, n.created_at AS "sentAt",
             'delivered' AS "status", n.category
      FROM notifications n
      LEFT JOIN users u ON u.id = n.recipient_id
      WHERE n.tenant_id = $1
    `;
    const params = [tenantId];

    if (memberId) {
      query += ` AND n.recipient_id = $2`;
      params.push(memberId);
    }

    query += ` ORDER BY n.created_at DESC LIMIT ${limit}`;
    const res = await pool.query(query, params);
    return res.rows;
  }
}

module.exports = new MembersRepository();

