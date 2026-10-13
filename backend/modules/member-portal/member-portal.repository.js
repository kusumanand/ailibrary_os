const pool = require('../../db/pool');

/**
 * Member Portal Repository
 * Single Responsibility: Database queries and transactions for the member self-service portal.
 */
class MemberPortalRepository {
  async getDashboardData(memberId, tenantId) {
    const userRes = await pool.query(
      `SELECT u.id, u.full_name AS "name", u.email, u.phone_number AS "phone",
              u.wallet_balance AS "walletBalance", u.membership_expiry AS "expiryDate",
              u.card_number AS "cardNumber", u.card_barcode AS "cardBarcode", u.card_status AS "cardStatus",
              u.is_active AS "isActive", u.address, u.city, u.state, u.pincode,
              mp.name AS "membershipPlan", mp.max_books_allowed AS "allowedBooks", mp.max_borrow_days AS "maxBorrowDays",
              br.name AS "branchName", br.id AS "branchId"
       FROM users u
       LEFT JOIN membership_plans mp ON mp.id = u.membership_plan_id
       LEFT JOIN branches br ON br.id = u.branch_id
       WHERE u.id = $1 AND u.tenant_id = $2`,
      [memberId, tenantId]
    );

    if (userRes.rows.length === 0) {
      return null;
    }
    const profile = userRes.rows[0];

    const loansRes = await pool.query(
      `SELECT cr.id, cr.due_date AS "dueDate", cr.issued_at AS "issuedAt", cr.status,
              cr.fine_amount AS "fineAmount", cr.fine_paid AS "finePaid",
              (cr.due_date - CURRENT_DATE) AS "daysRemaining",
              COALESCE((SELECT COUNT(*) FROM circulation_events ce WHERE ce.circulation_id = cr.id AND ce.event_type = 'renew'), 0) AS "renewCount",
              b.id AS "bookId", b.title, b.author, b.cover_image_url AS "coverUrl", b.category,
              bc.barcode, br.name AS "branchName"
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       LEFT JOIN branches br ON br.id = cr.branch_id
       WHERE cr.member_id = $1 AND cr.tenant_id = $2 AND cr.status IN ('issued', 'overdue')
       ORDER BY cr.due_date ASC`,
      [memberId, tenantId]
    );

    const activeLoans = loansRes.rows;
    const dueSoonLoans = activeLoans.filter(l => l.daysRemaining >= 0 && l.daysRemaining <= 3);
    const overdueLoans = activeLoans.filter(l => l.daysRemaining < 0 || l.status === 'overdue');

    const resvRes = await pool.query(
      `SELECT r.id, r.status, r.created_at AS "createdAt",
              r.pickup_branch_id AS "pickupBranchId", br.name AS "pickupBranchName",
              r.copy_id AS "copyId", bc.barcode AS "copyBarcode",
              b.id AS "bookId", b.title, b.author, b.cover_image_url AS "coverUrl",
              (SELECT COUNT(*) FROM reservations r2 WHERE r2.book_id = r.book_id AND r2.status = 'pending' AND r2.created_at <= r.created_at) AS "queuePosition"
       FROM reservations r
       JOIN books b ON b.id = r.book_id
       LEFT JOIN branches br ON br.id = r.pickup_branch_id
       LEFT JOIN book_copies bc ON bc.id = r.copy_id
       WHERE r.member_id = $1 AND r.tenant_id = $2 AND r.status IN ('pending', 'approved', 'ready', 'available')
       ORDER BY r.created_at DESC`,
      [memberId, tenantId]
    );

    const finesRes = await pool.query(
      `SELECT COALESCE(SUM(fine_amount - fine_paid - COALESCE(waived_amount, 0)), 0) AS "unpaidFines"
       FROM circulation_records
       WHERE member_id = $1 AND tenant_id = $2 AND (fine_amount - fine_paid - COALESCE(waived_amount, 0)) > 0`,
      [memberId, tenantId]
    );
    const unpaidFines = parseFloat(finesRes.rows[0].unpaidFines) || 0;

    const wishRes = await pool.query(
      `SELECT COUNT(*) AS "count" FROM member_wishlist WHERE member_id = $1 AND tenant_id = $2`,
      [memberId, tenantId]
    );

    const ticketsRes = await pool.query(
      `SELECT COUNT(*) AS "count" FROM support_tickets WHERE member_id = $1 AND tenant_id = $2 AND status IN ('open', 'in_progress')`,
      [memberId, tenantId]
    ).catch(() => ({ rows: [{ count: 0 }] }));

    const digitalRes = await pool.query(
      `SELECT b.id, b.title, b.author, b.cover_image_url AS "coverUrl", b.category, b.is_digital AS "isDigital",
              rp.current_page AS "currentPage", rp.total_pages AS "totalPages",
              rp.last_read_at AS "lastReadAt"
       FROM user_reading_progress rp
       JOIN books b ON b.id = rp.book_id
       WHERE rp.user_id = $1 AND rp.tenant_id = $2
       ORDER BY rp.last_read_at DESC
       LIMIT 4`,
      [memberId, tenantId]
    ).catch(() => ({ rows: [] }));

    const recommendations = await this.getPersonalizedRecommendations(memberId, tenantId);

    return {
      profile,
      metrics: {
        totalBorrowed: activeLoans.length,
        dueSoonCount: dueSoonLoans.length,
        overdueCount: overdueLoans.length,
        activeReservations: resvRes.rows.length,
        unpaidFines,
        walletBalance: parseFloat(profile.walletBalance) || 0,
        wishlistCount: parseInt(wishRes.rows[0].count, 10) || 0,
        openTicketsCount: parseInt(ticketsRes.rows[0].count, 10) || 0
      },
      activeLoans,
      dueSoonLoans,
      overdueLoans,
      reservations: resvRes.rows,
      recentDigitalReads: digitalRes.rows,
      recommendations
    };
  }

  async getPersonalizedRecommendations(memberId, tenantId) {
    try {
      // 0. Get member's assigned branch
      const uRes = await pool.query(`SELECT branch_id FROM users WHERE id = $1 AND tenant_id = $2`, [memberId, tenantId]);
      const branchId = uRes.rows[0]?.branch_id || null;
      const bcFilter = branchId ? `AND bc.branch_id = '${branchId}'` : '';

      // 1. Get member's top read/wishlist categories
      const catRes = await pool.query(
        `SELECT b.category, COUNT(*) AS count
         FROM (
           SELECT bc.book_id FROM circulation_records cr
           JOIN book_copies bc ON bc.id = cr.copy_id
           WHERE cr.member_id = $1 AND cr.tenant_id = $2
           UNION ALL
           SELECT mw.book_id FROM member_wishlist mw
           WHERE mw.member_id = $1 AND mw.tenant_id = $2
         ) u_books
         JOIN books b ON b.id = u_books.book_id
         WHERE b.category IS NOT NULL
         GROUP BY b.category
         ORDER BY count DESC
         LIMIT 3`,
        [memberId, tenantId]
      );

      const topCategories = catRes.rows.map(r => r.category).filter(Boolean);

      // 2. Query books matching top categories, or fallback to most popular/newest
      let recQuery = '';
      let recParams = [tenantId, memberId];

      if (topCategories.length > 0) {
        recQuery = `
          SELECT b.id, b.title, b.author, b.isbn, COALESCE(b.category, 'General') AS category, b.cover_image_url AS "coverUrl",
                 b.is_digital AS "isDigital", b.description, b.publisher, b.publish_year AS "publishYear",
                 COALESCE((SELECT AVG(brw.rating)::NUMERIC(10,1) FROM book_reviews brw WHERE brw.book_id = b.id), 4.5) AS "avgRating",
                 (SELECT COUNT(*) FROM book_copies bc WHERE bc.book_id = b.id AND bc.tenant_id = $1 AND bc.status = 'available' ${bcFilter}) AS "availableCopies",
                 (SELECT COUNT(*) FROM book_copies bc WHERE bc.book_id = b.id AND bc.tenant_id = $1 ${bcFilter}) AS "totalCopies"
          FROM books b
          WHERE b.tenant_id = $1 AND b.is_active = true
            ${branchId ? `AND (b.is_digital = true OR EXISTS (SELECT 1 FROM book_copies bc_rec WHERE bc_rec.book_id = b.id AND bc_rec.branch_id = '${branchId}'))` : ''}
            AND b.category = ANY($3)
            AND b.id NOT IN (
              SELECT bc.book_id FROM circulation_records cr
              JOIN book_copies bc ON bc.id = cr.copy_id
              WHERE cr.member_id = $2 AND cr.status IN ('issued', 'overdue')
            )
          ORDER BY b.created_at DESC
          LIMIT 6
        `;
        recParams.push(topCategories);
      } else {
        recQuery = `
          SELECT b.id, b.title, b.author, b.isbn, COALESCE(b.category, 'General') AS category, b.cover_image_url AS "coverUrl",
                 b.is_digital AS "isDigital", b.description, b.publisher, b.publish_year AS "publishYear",
                 COALESCE((SELECT AVG(brw.rating)::NUMERIC(10,1) FROM book_reviews brw WHERE brw.book_id = b.id), 4.5) AS "avgRating",
                 (SELECT COUNT(*) FROM book_copies bc WHERE bc.book_id = b.id AND bc.tenant_id = $1 AND bc.status = 'available' ${bcFilter}) AS "availableCopies",
                 (SELECT COUNT(*) FROM book_copies bc WHERE bc.book_id = b.id AND bc.tenant_id = $1 ${bcFilter}) AS "totalCopies"
          FROM books b
          WHERE b.tenant_id = $1 AND b.is_active = true
            ${branchId ? `AND (b.is_digital = true OR EXISTS (SELECT 1 FROM book_copies bc_rec WHERE bc_rec.book_id = b.id AND bc_rec.branch_id = '${branchId}'))` : ''}
            AND b.id NOT IN (
              SELECT bc.book_id FROM circulation_records cr
              JOIN book_copies bc ON bc.id = cr.copy_id
              WHERE cr.member_id = $2 AND cr.status IN ('issued', 'overdue')
            )
          ORDER BY b.created_at DESC
          LIMIT 6
        `;
      }

      const recRes = await pool.query(recQuery, recParams);
      return recRes.rows;
    } catch (err) {
      console.error('Error generating personalized recommendations:', err);
      return [];
    }
  }

  async getMemberLoans(memberId, tenantId) {
    const result = await pool.query(
      `SELECT cr.id, cr.copy_id AS "copyId", cr.issued_at AS "issuedAt", cr.due_date AS "dueDate",
              cr.returned_at AS "returnedAt", cr.fine_amount AS "fineAmount", cr.fine_paid AS "finePaid",
              cr.status, (cr.due_date - CURRENT_DATE) AS "daysRemaining",
              COALESCE((SELECT COUNT(*) FROM circulation_events ce WHERE ce.circulation_id = cr.id AND ce.event_type = 'renew'), 0) AS "renewCount",
              b.id AS "bookId", b.title, b.author, b.isbn, b.category, b.cover_image_url AS "coverUrl",
              bc.barcode, br.name AS "branchName"
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       LEFT JOIN branches br ON br.id = cr.branch_id
       WHERE cr.member_id = $1 AND cr.tenant_id = $2
       ORDER BY CASE WHEN cr.status IN ('issued', 'overdue') THEN 0 ELSE 1 END, cr.due_date ASC`,
      [memberId, tenantId]
    );
    return result.rows;
  }

  async renewLoanTx(loanId, memberId, tenantId) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const loanRes = await client.query(
        `SELECT cr.id, cr.copy_id, cr.due_date, cr.status, cr.fine_amount, cr.fine_paid,
                bc.book_id, u.is_active, u.card_status,
                COALESCE(mp.max_borrow_days, 14) AS "maxDays"
         FROM circulation_records cr
         JOIN book_copies bc ON bc.id = cr.copy_id
         JOIN users u ON u.id = cr.member_id
         LEFT JOIN membership_plans mp ON mp.id = u.membership_plan_id
         WHERE cr.id = $1 AND cr.member_id = $2 AND cr.tenant_id = $3
         FOR UPDATE OF cr`,
        [loanId, memberId, tenantId]
      );

      if (loanRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return { notFound: true };
      }

      const loan = loanRes.rows[0];

      if (loan.status === 'returned') {
        await client.query('ROLLBACK');
        return { error: 'Cannot renew a book that has already been returned.', status: 400 };
      }

      if (!loan.is_active || loan.card_status === 'blocked' || loan.card_status === 'suspended') {
        await client.query('ROLLBACK');
        return { error: 'Account is currently inactive or suspended. Renewal disallowed.', status: 403 };
      }

      const unpaidFine = (parseFloat(loan.fine_amount) || 0) - (parseFloat(loan.fine_paid) || 0);
      if (unpaidFine > 50) {
        await client.query('ROLLBACK');
        return { error: `Please settle outstanding fines (₹${unpaidFine.toFixed(2)}) before renewing books.`, status: 403 };
      }

      const renewCountRes = await client.query(
        `SELECT COUNT(*) AS count FROM circulation_events WHERE circulation_id = $1 AND event_type = 'renew'`,
        [loanId]
      );
      const renewalsUsed = parseInt(renewCountRes.rows[0].count, 10) || 0;
      if (renewalsUsed >= 3) {
        await client.query('ROLLBACK');
        return { error: 'Maximum renewal limit (3 times) reached for this loan.', status: 400 };
      }

      const reservationRes = await client.query(
        `SELECT id FROM reservations WHERE book_id = $1 AND tenant_id = $2 AND status = 'pending' AND member_id != $3`,
        [loan.book_id, tenantId, memberId]
      );
      if (reservationRes.rows.length > 0) {
        await client.query('ROLLBACK');
        return { error: 'This title is reserved by another reader on the waitlist. Please return it on time.', status: 409 };
      }

      const extensionDays = loan.maxDays || 14;
      const updateRes = await client.query(
        `UPDATE circulation_records
         SET due_date = CURRENT_DATE + $1::INTEGER,
             status = 'issued'
         WHERE id = $2 AND tenant_id = $3
         RETURNING id, due_date AS "newDueDate", status`,
        [extensionDays, loanId, tenantId]
      );

      await client.query(
        `INSERT INTO circulation_events (tenant_id, circulation_id, actor_id, event_type, metadata)
         VALUES ($1, $2, $3, 'renew', $4)`,
        [tenantId, loanId, memberId, JSON.stringify({ renewedAt: new Date().toISOString(), extensionDays })]
      );

      await client.query('COMMIT');
      return {
        success: true,
        newDueDate: updateRes.rows[0].newDueDate,
        renewalsUsed
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async getWishlist(memberId, tenantId) {
    const result = await pool.query(
      `SELECT mw.id AS "wishlistId", mw.created_at AS "savedAt",
              b.id AS "bookId", b.title, b.author, b.isbn, b.category, b.cover_image_url AS "coverUrl",
              b.is_digital AS "isDigital", b.description,
              (SELECT COUNT(*) FROM book_copies bc WHERE bc.book_id = b.id AND bc.tenant_id = $2 AND bc.status = 'available') AS "availableCopies",
              (SELECT COUNT(*) FROM book_copies bc WHERE bc.book_id = b.id AND bc.tenant_id = $2) AS "totalCopies"
       FROM member_wishlist mw
       JOIN books b ON b.id = mw.book_id
       WHERE mw.member_id = $1 AND mw.tenant_id = $2
       ORDER BY mw.created_at DESC`,
      [memberId, tenantId]
    );
    return result.rows;
  }

  async addToWishlist(memberId, tenantId, bookId) {
    const result = await pool.query(
      `INSERT INTO member_wishlist (tenant_id, member_id, book_id)
       VALUES ($1, $2, $3)
       ON CONFLICT (tenant_id, member_id, book_id) DO NOTHING
       RETURNING id, book_id AS "bookId", created_at AS "createdAt"`,
      [tenantId, memberId, bookId]
    );
    return result.rows[0] || null;
  }

  async removeFromWishlist(memberId, tenantId, bookId) {
    await pool.query(
      `DELETE FROM member_wishlist WHERE tenant_id = $1 AND member_id = $2 AND (book_id = $3::uuid OR id = $3::uuid)`,
      [tenantId, memberId, bookId]
    );
  }

  async getFines(memberId, tenantId) {
    const finesRes = await pool.query(
      `SELECT cr.id AS "circulationId", cr.fine_amount AS "fineAmount", cr.fine_paid AS "finePaid",
              COALESCE(cr.waived_amount, 0) AS "waivedAmount",
              GREATEST(cr.fine_amount - cr.fine_paid - COALESCE(cr.waived_amount, 0), 0) AS "unpaidAmount",
              cr.fine_type AS "fineType", cr.fine_status AS "fineStatus",
              cr.damage_reason AS "damageReason", cr.remarks, cr.lost_at AS "lostAt",
              cr.due_date AS "dueDate", cr.returned_at AS "returnedAt", cr.status,
              b.id AS "bookId", b.title, b.author, b.cover_image_url AS "coverUrl", bc.barcode
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       WHERE cr.member_id = $1 AND cr.tenant_id = $2 AND cr.fine_amount > 0
       ORDER BY (cr.fine_amount - cr.fine_paid - COALESCE(cr.waived_amount, 0)) DESC, cr.due_date DESC`,
      [memberId, tenantId]
    );

    const paymentsRes = await pool.query(
      `SELECT mp.id, mp.receipt_number AS "receiptNumber", mp.amount, mp.payment_method AS "paymentMethod",
              mp.status, mp.notes, mp.created_at AS "createdAt",
              b.title AS "bookTitle"
       FROM member_payments mp
       LEFT JOIN circulation_records cr ON cr.id = mp.circulation_id
       LEFT JOIN book_copies bc ON bc.id = cr.copy_id
       LEFT JOIN books b ON b.id = bc.book_id
       WHERE mp.member_id = $1 AND mp.tenant_id = $2
       ORDER BY mp.created_at DESC`,
      [memberId, tenantId]
    ).catch(() => ({ rows: [] }));

    return {
      fines: finesRes.rows,
      payments: paymentsRes.rows
    };
  }

  async payFineTx(circulationId, memberId, tenantId, paymentMethod, amount) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const fineRes = await client.query(
        `SELECT cr.id, cr.fine_amount, cr.fine_paid, (cr.fine_amount - cr.fine_paid) AS unpaid,
                u.wallet_balance, b.title
         FROM circulation_records cr
         JOIN users u ON u.id = cr.member_id
         JOIN book_copies bc ON bc.id = cr.copy_id
         JOIN books b ON b.id = bc.book_id
         WHERE cr.id = $1 AND cr.member_id = $2 AND cr.tenant_id = $3
         FOR UPDATE OF cr, u`,
        [circulationId, memberId, tenantId]
      );

      if (fineRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return { notFound: true };
      }

      const fine = fineRes.rows[0];
      const unpaid = parseFloat(fine.unpaid) || 0;
      const payAmount = amount ? Math.min(parseFloat(amount), unpaid) : unpaid;

      if (payAmount <= 0) {
        await client.query('ROLLBACK');
        return { error: 'No unpaid fine balance on this record.', status: 400 };
      }

      if (paymentMethod === 'online_wallet') {
        const walletBal = parseFloat(fine.wallet_balance) || 0;
        if (walletBal < payAmount) {
          await client.query('ROLLBACK');
          return { error: `Insufficient wallet balance (₹${walletBal.toFixed(2)}). Please top-up or choose instant online payment.`, status: 400 };
        }

        await client.query(
          `UPDATE users SET wallet_balance = wallet_balance - $1 WHERE id = $2 AND tenant_id = $3`,
          [payAmount, memberId, tenantId]
        );
      }

      await client.query(
        `UPDATE circulation_records
         SET fine_paid = fine_paid + $1
         WHERE id = $2 AND tenant_id = $3`,
        [payAmount, circulationId, tenantId]
      );

      const receiptNum = `RCP-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
      const paymentRes = await client.query(
        `INSERT INTO member_payments (tenant_id, member_id, circulation_id, receipt_number, amount, payment_method, status, notes)
         VALUES ($1, $2, $3, $4, $5, $6, 'successful', $7)
         RETURNING id, receipt_number AS "receiptNumber", amount, payment_method AS "paymentMethod", status, created_at AS "createdAt"`,
        [tenantId, memberId, circulationId, receiptNum, payAmount, paymentMethod, `Settlement for "${fine.title}"`]
      );

      await client.query(
        `INSERT INTO notifications (tenant_id, recipient_id, type, category, priority, title, message, action_url)
         VALUES ($1, $2, 'success', 'circulation', 'normal', 'Fine Payment Receipt', $3, '/dashboard?tab=members')`,
        [
          tenantId,
          memberId,
          `Payment of ₹${payAmount.toFixed(2)} successful for "${fine.title}". Receipt #${receiptNum}.`
        ]
      ).catch(() => null);

      await client.query('COMMIT');
      return {
        success: true,
        receipt: paymentRes.rows[0],
        receiptNum,
        payAmount
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async getReadingHistory(memberId, tenantId, limit, offset) {
    const countRes = await pool.query(
      `SELECT COUNT(*) AS total FROM circulation_records WHERE member_id = $1 AND tenant_id = $2 AND status = 'returned'`,
      [memberId, tenantId]
    );
    const total = parseInt(countRes.rows[0].total, 10) || 0;

    const dataRes = await pool.query(
      `SELECT cr.id AS "circulationId", cr.issued_at AS "borrowDate", cr.returned_at AS "returnDate",
              (DATE(cr.returned_at) - DATE(cr.issued_at)) AS "readingDays",
              b.id AS "bookId", b.title, b.author, b.isbn, b.category, b.cover_image_url AS "coverUrl",
              br.name AS "branchName",
              brw.rating AS "myRating", brw.review_title AS "myReviewTitle"
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       LEFT JOIN branches br ON br.id = cr.branch_id
       LEFT JOIN book_reviews brw ON brw.book_id = b.id AND brw.member_id = $1 AND brw.tenant_id = $2
       WHERE cr.member_id = $1 AND cr.tenant_id = $2 AND cr.status = 'returned'
       ORDER BY cr.returned_at DESC
       LIMIT $3 OFFSET $4`,
      [memberId, tenantId, limit, offset]
    );

    return { total, rows: dataRes.rows };
  }

  async getSupportTickets(memberId, tenantId) {
    const result = await pool.query(
      `SELECT st.id, st.ticket_number AS "ticketNumber", st.category, st.subject,
              st.description, st.status, st.priority, st.created_at AS "createdAt",
              (SELECT COUNT(*) FROM support_ticket_messages stm WHERE stm.ticket_id = st.id) AS "replyCount"
       FROM support_tickets st
       WHERE st.member_id = $1 AND st.tenant_id = $2
       ORDER BY st.created_at DESC`,
      [memberId, tenantId]
    );
    return result.rows;
  }

  async createSupportTicket(tenantId, memberId, { category, subject, description, priority = 'normal' }) {
    const ticketNum = `TKT-${Math.floor(100000 + Math.random() * 900000)}`;
    const cat = category || 'general';

    const result = await pool.query(
      `INSERT INTO support_tickets (tenant_id, member_id, ticket_number, category, subject, description, priority, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'open')
       RETURNING id, ticket_number AS "ticketNumber", category, subject, description, priority, status, created_at AS "createdAt"`,
      [tenantId, memberId, ticketNum, cat, subject, description, priority]
    );

    await pool.query(
      `INSERT INTO support_ticket_messages (ticket_id, sender_id, sender_role, message)
       VALUES ($1, $2, 'member', $3)`,
      [result.rows[0].id, memberId, description]
    );

    return result.rows[0];
  }

  async getTicketDetail(ticketId, memberId, tenantId) {
    const ticketRes = await pool.query(
      `SELECT st.id, st.ticket_number AS "ticketNumber", st.category, st.subject,
              st.description, st.status, st.priority, st.created_at AS "createdAt"
       FROM support_tickets st
       WHERE st.id = $1 AND st.member_id = $2 AND st.tenant_id = $3`,
      [ticketId, memberId, tenantId]
    );

    if (ticketRes.rows.length === 0) {
      return null;
    }

    const messagesRes = await pool.query(
      `SELECT stm.id, stm.sender_role AS "senderRole", stm.message, stm.created_at AS "createdAt",
              u.full_name AS "senderName"
       FROM support_ticket_messages stm
       JOIN users u ON u.id = stm.sender_id
       WHERE stm.ticket_id = $1
       ORDER BY stm.created_at ASC`,
      [ticketId]
    );

    return {
      ticket: ticketRes.rows[0],
      messages: messagesRes.rows
    };
  }

  async replyToTicket(ticketId, memberId, tenantId, message) {
    const ticketRes = await pool.query(
      `SELECT id FROM support_tickets WHERE id = $1 AND member_id = $2 AND tenant_id = $3`,
      [ticketId, memberId, tenantId]
    );
    if (ticketRes.rows.length === 0) {
      return null;
    }

    const result = await pool.query(
      `INSERT INTO support_ticket_messages (ticket_id, sender_id, sender_role, message)
       VALUES ($1, $2, 'member', $3)
       RETURNING id, sender_role AS "senderRole", message, created_at AS "createdAt"`,
      [ticketId, memberId, message.trim()]
    );
    return result.rows[0];
  }

  async getUserPasswordHash(userId, tenantId) {
    const userRes = await pool.query(
      `SELECT password_hash FROM users WHERE id = $1 AND tenant_id = $2`,
      [userId, tenantId]
    );
    return userRes.rows[0]?.password_hash || null;
  }

  async updateUserPassword(userId, tenantId, newHash) {
    await pool.query(
      `UPDATE users SET password_hash = $1 WHERE id = $2 AND tenant_id = $3`,
      [newHash, userId, tenantId]
    );
  }

  async getBookReviews(bookId, tenantId) {
    const reviewsRes = await pool.query(
      `SELECT br.id, br.rating, br.review_title AS "reviewTitle", br.review_text AS "reviewText",
              br.is_verified_read AS "isVerifiedRead", br.created_at AS "createdAt",
              br.member_id AS "memberId", u.full_name AS "memberName"
       FROM book_reviews br
       JOIN users u ON u.id = br.member_id
       WHERE br.book_id = $1 AND br.tenant_id = $2
       ORDER BY br.created_at DESC`,
      [bookId, tenantId]
    );

    const statsRes = await pool.query(
      `SELECT AVG(rating)::NUMERIC(10,1) AS "avgRating", COUNT(*) AS "totalReviews"
       FROM book_reviews
       WHERE book_id = $1 AND tenant_id = $2`,
      [bookId, tenantId]
    );

    return {
      reviews: reviewsRes.rows,
      avgRating: parseFloat(statsRes.rows[0].avgRating) || 0,
      totalReviews: parseInt(statsRes.rows[0].totalReviews, 10) || 0
    };
  }

  async submitBookReview(bookId, memberId, tenantId, { rating, reviewTitle, reviewText }) {
    const verifiedCheck = await pool.query(
      `SELECT cr.id FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       WHERE bc.book_id = $1 AND cr.member_id = $2 AND cr.tenant_id = $3
       LIMIT 1`,
      [bookId, memberId, tenantId]
    );
    const isVerifiedRead = verifiedCheck.rows.length > 0;

    const result = await pool.query(
      `INSERT INTO book_reviews (tenant_id, book_id, member_id, rating, review_title, review_text, is_verified_read, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP)
       ON CONFLICT (tenant_id, book_id, member_id) DO UPDATE
       SET rating = EXCLUDED.rating,
           review_title = EXCLUDED.review_title,
           review_text = EXCLUDED.review_text,
           is_verified_read = EXCLUDED.is_verified_read,
           updated_at = CURRENT_TIMESTAMP
       RETURNING id, rating, review_title AS "reviewTitle", review_text AS "reviewText", is_verified_read AS "isVerifiedRead", created_at AS "createdAt"`,
      [tenantId, bookId, memberId, rating, reviewTitle || '', reviewText || '', isVerifiedRead]
    );
    return result.rows[0];
  }

  async getPreferences(memberId, tenantId) {
    const result = await pool.query(
      `SELECT in_app_enabled AS "inAppEnabled", email_enabled AS "emailEnabled",
              whatsapp_enabled AS "whatsappEnabled", push_enabled AS "pushEnabled", sms_enabled AS "smsEnabled"
       FROM notification_preferences
       WHERE tenant_id = $1 AND user_id = $2`,
      [tenantId, memberId]
    ).catch(() => ({ rows: [] }));

    if (result.rows.length === 0) {
      return {
        inAppEnabled: true,
        emailEnabled: true,
        whatsappEnabled: true,
        pushEnabled: true,
        smsEnabled: false
      };
    }
    return result.rows[0];
  }

  async updatePreferences(memberId, tenantId, { inAppEnabled, emailEnabled, whatsappEnabled, pushEnabled, smsEnabled }) {
    const result = await pool.query(
      `INSERT INTO notification_preferences (tenant_id, user_id, in_app_enabled, email_enabled, whatsapp_enabled, push_enabled, sms_enabled)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (tenant_id, user_id) DO UPDATE
       SET in_app_enabled = EXCLUDED.in_app_enabled,
           email_enabled = EXCLUDED.email_enabled,
           whatsapp_enabled = EXCLUDED.whatsapp_enabled,
           push_enabled = EXCLUDED.push_enabled,
           sms_enabled = EXCLUDED.sms_enabled,
           updated_at = CURRENT_TIMESTAMP
       RETURNING in_app_enabled AS "inAppEnabled", email_enabled AS "emailEnabled", whatsapp_enabled AS "whatsappEnabled", push_enabled AS "pushEnabled", sms_enabled AS "smsEnabled"`,
      [tenantId, memberId, inAppEnabled ?? true, emailEnabled ?? true, whatsappEnabled ?? true, pushEnabled ?? true, smsEnabled ?? false]
    );
    return result.rows[0];
  }
}

module.exports = new MemberPortalRepository();

