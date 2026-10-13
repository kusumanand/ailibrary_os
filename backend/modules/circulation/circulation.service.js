const pool = require('../../db/pool');
const circulationRepository = require('./circulation.repository');
const { calculateSmartDueDate } = require('./circulation.helpers');
const { logAction } = require('../../utils/audit');
const communicationService = require('../../services/communicationService');

/**
 * Circulation Service
 * Single Responsibility: Business logic, loan rules, fine calculations, transactions, and event dispatches.
 */
class CirculationService {
  async getMyBorrowed(tenantId, userId) {
    return circulationRepository.getMyBorrowed(tenantId, userId);
  }

  async getMyHistory(tenantId, userId) {
    return circulationRepository.getMyHistory(tenantId, userId);
  }

  async getMyFines(tenantId, userId) {
    return circulationRepository.getMyFines(tenantId, userId);
  }

  async listCirculation(tenantId, branchId = null) {
    return circulationRepository.listCirculation(tenantId, branchId);
  }

  async getOverdue(tenantId, branchId = null) {
    return circulationRepository.getOverdue(tenantId, branchId);
  }

  async getMemberCirculation(tenantId, memberId) {
    return circulationRepository.getMemberCirculation(tenantId, memberId);
  }

  async getFinePayments({ tenantId, circulationId }) {
    return circulationRepository.getPaymentHistory(tenantId, circulationId);
  }

  async getReturnDetails({ tenantId, circulationId }) {
    const details = await circulationRepository.getReturnDetails(tenantId, circulationId);
    if (!details) return { error: 'RECORD_NOT_FOUND' };

    const { record, previousOutstanding, payments } = details;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dueDate = new Date(record.dueDate);
    dueDate.setHours(0, 0, 0, 0);
    const issueDate = new Date(record.issueDate);
    issueDate.setHours(0, 0, 0, 0);

    const daysBorrowed = Math.max(0, Math.round((today - issueDate) / 86400000));
    const daysOverdue = Math.max(0, Math.round((today - dueDate) / 86400000));
    const dailyFineRate = parseFloat(record.finePerDay || 2.00);
    const overdueFine = parseFloat((daysOverdue * dailyFineRate).toFixed(2));
    const bookValue = parseFloat(record.purchasePrice || record.bookPrice || 500.00);

    return {
      data: {
        record,
        calculation: {
          issueDate: record.issueDate,
          dueDate: record.dueDate,
          today: today.toISOString().split('T')[0],
          daysBorrowed,
          daysOverdue,
          dailyFineRate,
          overdueFine,
          bookValue,
          damageOptions: [
            { level: 'minor', label: 'Minor Damage (₹50.00)', amount: 50.00, description: 'Slight page tear, pencil marks, minor wear' },
            { level: 'moderate', label: 'Moderate Damage (₹150.00)', amount: 150.00, description: 'Water stain, broken spine, loose pages' },
            { level: 'severe', label: 'Severe Damage (₹300.00)', amount: 300.00, description: 'Missing pages, ruined cover, liquid spillage' },
            { level: 'custom', label: 'Custom Amount', amount: 0, description: 'Staff assessed custom charge' }
          ]
        },
        previousOutstanding,
        payments
      }
    };
  }

  async issueBook({ tenantId, userId, barcode, copyId, rfidTag, memberId, borrowDays, holidayAware, branchId, ipAddress }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const isUuid = copyId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(copyId);
      const queryParams = [tenantId];
      let copyWhere = '';
      if (isUuid) {
        queryParams.push(copyId);
        copyWhere = `bc.id = $2`;
      } else if (barcode) {
        queryParams.push(barcode.trim());
        copyWhere = `(bc.barcode = $2 OR bc.rfid_tag_id = $2)`;
      } else if (rfidTag) {
        queryParams.push(rfidTag.trim());
        copyWhere = `bc.rfid_tag_id = $2`;
      } else {
        await client.query('ROLLBACK');
        return { error: 'COPY_NOT_FOUND' };
      }

      const copyResult = await client.query(
        `SELECT bc.id, bc.book_id, bc.branch_id, bc.status, bc.barcode, bc.rfid_tag_id AS "rfidTag",
                b.title AS "bookTitle", br.name AS "branchName"
         FROM book_copies bc
         JOIN books b ON b.id = bc.book_id
         JOIN branches br ON br.id = bc.branch_id
         WHERE bc.tenant_id = $1 AND ${copyWhere}
         FOR UPDATE OF bc`,
        queryParams
      );

      if (copyResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return { error: 'COPY_NOT_FOUND' };
      }

      const copy = copyResult.rows[0];
      if (copy.status !== 'available') {
        await client.query('ROLLBACK');
        return { error: 'COPY_NOT_AVAILABLE', status: copy.status };
      }

      // Branch Context Validation: If branchId is provided, copy must belong to that branch
      if (branchId && copy.branch_id !== branchId) {
        await client.query('ROLLBACK');
        return {
          error: 'BRANCH_MISMATCH',
          message: `This book copy belongs to ${copy.branchName || 'another branch'} and cannot be issued from your current branch.`
        };
      }

      // RFID Mismatch Validation: If rfidTag was explicitly passed, verify it matches the physical copy
      if (rfidTag && copy.rfidTag && rfidTag.trim() !== copy.rfidTag.trim()) {
        await client.query('ROLLBACK');
        return {
          error: 'RFID_MISMATCH',
          message: 'The provided RFID tag does not match the selected physical book copy.'
        };
      }

      // RFID Requirement Rule Check: If tenant plan mandates RFID and copy has no RFID tag
      const rfidCheck = await client.query(
        `SELECT COALESCE(pff.is_enabled, false) AS "rfidRequired"
         FROM tenants t
         LEFT JOIN plan_feature_flags pff ON pff.plan = t.subscription_tier AND pff.feature_flag = 'RFID'
         WHERE t.id = $1`,
        [tenantId]
      );
      const isRfidMandated = rfidCheck.rows[0]?.rfidRequired === true;
      if (isRfidMandated && !copy.rfidTag) {
        await client.query('ROLLBACK');
        return {
          error: 'RFID_REQUIRED',
          message: 'This book copy does not have an assigned RFID tag, which is required for issuance under your library circulation policy.'
        };
      }

      const memberResult = await client.query(
        `SELECT id, full_name, email FROM users WHERE id = $1 AND tenant_id = $2`,
        [memberId, tenantId]
      );
      if (memberResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return { error: 'MEMBER_NOT_FOUND' };
      }
      const member = memberResult.rows[0];

      const dueDate = calculateSmartDueDate(borrowDays || 14, holidayAware !== false);

      const insertResult = await client.query(
        `INSERT INTO circulation_records (tenant_id, branch_id, copy_id, member_id, issued_by, due_date, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'issued')
         RETURNING id, issued_at::date AS "issueDate", due_date AS "dueDate"`,
        [tenantId, copy.branch_id, copy.id, memberId, userId, dueDate]
      );

      await client.query(
        `UPDATE book_copies SET status = 'issued' WHERE id = $1`,
        [copy.id]
      );
      await client.query(
        `INSERT INTO circulation_events (tenant_id, circulation_id, actor_id, event_type)
         VALUES ($1, $2, $3, 'issue')`,
        [tenantId, insertResult.rows[0].id, userId]
      );

      await client.query('COMMIT');

      // Async Non-blocking Communication Dispatch
      communicationService.emitEvent('BOOK_ISSUED', {
        tenantId,
        userId: memberId,
        eventId: `evt_issue_${insertResult.rows[0].id}`,
        category: 'circulation',
        variables: {
          barcode: copy.barcode,
          rfid_tag: copy.rfidTag || '',
          book_title: copy.bookTitle,
          due_date: String(dueDate)
        }
      });

      await logAction({
        tenantId,
        userId,
        action: 'BOOK_ISSUE',
        resourceType: 'circulation_records',
        resourceId: copy.barcode,
        details: { memberId, copyId: copy.id, rfidTag: copy.rfidTag, branchId: copy.branch_id },
        ipAddress
      });

      return {
        data: {
          ...insertResult.rows[0],
          barcode: copy.barcode,
          rfidTag: copy.rfidTag,
          copyId: copy.id,
          bookTitle: copy.bookTitle,
          memberName: member.full_name,
          memberId,
          status: 'issued'
        }
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async processReturnTransaction({
    tenantId,
    userId,
    circulationId,
    outcome = 'returned',
    returnDate,
    damageSeverity,
    damageReason,
    damageFine,
    replacementCharge,
    remarks,
    paidAmount = 0,
    paymentMethod = 'cash',
    returnBranchId,
    ipAddress
  }) {
    await circulationRepository.ensureFinePaymentsTable();
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const recordResult = await client.query(
        `SELECT cr.id, cr.branch_id, cr.copy_id, cr.issued_at, cr.due_date, cr.status, cr.member_id,
                cr.fine_amount, cr.fine_paid, COALESCE(cr.waived_amount, 0) AS "waivedAmount",
                u.full_name AS "memberName", u.email AS "memberEmail",
                b.id AS "bookId", b.title AS "bookTitle", b.author AS "bookAuthor",
                COALESCE(mp.fine_per_day, 2.00) AS "finePerDay",
                bc.branch_id AS "copyBranchId", COALESCE(bc.purchase_price, b.price, 500.00) AS "purchasePrice", bc.barcode
         FROM circulation_records cr
         JOIN book_copies bc ON bc.id = cr.copy_id
         JOIN books b ON b.id = bc.book_id
         JOIN users u ON u.id = cr.member_id
         LEFT JOIN membership_plans mp ON mp.id = u.membership_plan_id
         WHERE cr.id = $1 AND cr.tenant_id = $2
         FOR UPDATE OF cr`,
        [circulationId, tenantId]
      );

      if (recordResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return { error: 'RECORD_NOT_FOUND' };
      }

      const record = recordResult.rows[0];
      if (record.status === 'returned' || record.status === 'lost') {
        await client.query('ROLLBACK');
        return { error: 'ALREADY_PROCESSED', status: record.status };
      }

      const effectiveReturnBranchId = returnBranchId || record.branch_id || record.copyBranchId;

      // Calculate Dates and Overdue Fine
      const retDateObj = returnDate ? new Date(returnDate) : new Date();
      retDateObj.setHours(0, 0, 0, 0);
      const dueDate = new Date(record.due_date);
      dueDate.setHours(0, 0, 0, 0);
      const issueDate = new Date(record.issued_at);
      issueDate.setHours(0, 0, 0, 0);

      const daysBorrowed = Math.max(0, Math.round((retDateObj - issueDate) / 86400000));
      const daysOverdue = Math.max(0, Math.round((retDateObj - dueDate) / 86400000));
      const dailyFineRate = parseFloat(record.finePerDay || 2.00);
      const overdueFine = parseFloat((daysOverdue * dailyFineRate).toFixed(2));

      const normalizedOutcome = (outcome || 'returned').toLowerCase();
      let lateFine = overdueFine;
      let lostCharge = 0;
      let damageCharge = 0;
      let fineType = 'none';

      if (normalizedOutcome === 'lost') {
        lostCharge = Math.max(0, parseFloat(replacementCharge !== undefined && replacementCharge !== '' ? replacementCharge : (record.purchasePrice || 500.00)));
        fineType = 'lost';
      } else if (normalizedOutcome === 'damaged') {
        if (damageFine !== undefined && damageFine !== '' && !isNaN(parseFloat(damageFine))) {
          damageCharge = Math.max(0, parseFloat(damageFine));
        } else if (damageSeverity === 'minor') {
          damageCharge = 50.00;
        } else if (damageSeverity === 'severe') {
          damageCharge = 300.00;
        } else {
          damageCharge = 150.00;
        }
        fineType = 'damaged';
      } else {
        fineType = lateFine > 0 ? 'overdue' : 'none';
      }

      const currentTransactionFine = parseFloat((lateFine + lostCharge + damageCharge).toFixed(2));

      // Get Previous Outstanding from other records
      const prevOutstandingRes = await client.query(
        `SELECT COALESCE(SUM(GREATEST(cr.fine_amount - cr.fine_paid - COALESCE(cr.waived_amount, 0), 0)), 0) AS "previousOutstanding"
         FROM circulation_records cr
         WHERE cr.tenant_id = $1 AND cr.member_id = $2 AND cr.id != $3 AND (cr.fine_amount - cr.fine_paid - COALESCE(cr.waived_amount, 0)) > 0`,
        [tenantId, record.member_id, record.id]
      );
      const previousOutstanding = parseFloat(prevOutstandingRes.rows[0]?.previousOutstanding || 0);
      const totalOutstanding = parseFloat((currentTransactionFine + previousOutstanding).toFixed(2));

      // Validate payment
      const paymentInput = parseFloat(paidAmount || 0);
      if (isNaN(paymentInput) || paymentInput < 0) {
        await client.query('ROLLBACK');
        return { error: 'INVALID_PAYMENT_AMOUNT', message: 'Payment amount cannot be negative.' };
      }
      // Convert to paise for safe currency calculations and comparison
      const currentTransactionFinePaise = Math.round(currentTransactionFine * 100);
      const prevOutstandingPaise = Math.round(previousOutstanding * 100);
      const totalOutstandingPaise = currentTransactionFinePaise + prevOutstandingPaise;
      const paymentInputPaise = Math.round(paymentInput * 100);

      if (paymentInputPaise > totalOutstandingPaise && totalOutstandingPaise > 0) {
        await client.query('ROLLBACK');
        return { error: 'PAYMENT_EXCEEDS_OUTSTANDING', message: `Payment of ₹${(paymentInputPaise / 100).toFixed(2)} exceeds total outstanding amount of ₹${(totalOutstandingPaise / 100).toFixed(2)}.` };
      }

      const paidTodayPaise = Math.min(paymentInputPaise, totalOutstandingPaise);
      const paidOnThisLoanPaise = Math.min(paidTodayPaise, currentTransactionFinePaise);
      const excessPaidPaise = Math.max(0, paidTodayPaise - paidOnThisLoanPaise);
      const remainingOnThisLoanPaise = Math.max(0, currentTransactionFinePaise - paidOnThisLoanPaise);
      const totalRemainingBalancePaise = Math.max(0, totalOutstandingPaise - paidTodayPaise);

      const paidToday = paidTodayPaise / 100;
      const paidOnThisLoan = paidOnThisLoanPaise / 100;
      const excessPaid = excessPaidPaise / 100;
      const remainingOnThisLoan = remainingOnThisLoanPaise / 100;
      const totalRemainingBalance = totalRemainingBalancePaise / 100;

      let fineStatus = 'paid';
      if (currentTransactionFinePaise > 0) {
        if (paidOnThisLoanPaise === 0) {
          fineStatus = 'pending';
        } else if (paidOnThisLoanPaise < currentTransactionFinePaise) {
          fineStatus = 'partially_paid';
        } else {
          fineStatus = 'paid';
        }
      }

      let paymentStatus = 'NO_FINE';
      if (totalOutstandingPaise > 0) {
        if (paidTodayPaise === 0) {
          paymentStatus = 'UNPAID';
        } else if (paidTodayPaise < totalOutstandingPaise) {
          paymentStatus = 'PARTIALLY PAID';
        } else {
          paymentStatus = 'PAID';
        }
      }

      let updateResult;
      let readyReservationId = null;

      if (normalizedOutcome === 'damaged') {
        updateResult = await client.query(
          `UPDATE circulation_records
           SET status = 'returned',
               returned_at = $1,
               returned_to = $2,
               fine_amount = $3,
               fine_paid = $4,
               fine_type = 'damaged',
               fine_status = $5,
               damage_reason = $6,
               remarks = $7,
               return_branch_id = $8
           WHERE id = $9
           RETURNING id, status, returned_at::date AS "returnDate", fine_amount AS "accruedFine", fine_paid AS "finePaid",
                     fine_type AS "fineType", fine_status AS "fineStatus", return_branch_id AS "returnBranchId"`,
          [
            returnDate ? new Date(returnDate) : new Date(),
            userId,
            currentTransactionFine,
            paidOnThisLoan,
            fineStatus,
            damageReason || 'Damaged copy reported during return',
            remarks || null,
            effectiveReturnBranchId,
            record.id
          ]
        );

        await client.query(
          `UPDATE book_copies
           SET status = 'damaged', condition = 'damaged',
               branch_id = COALESCE($1, branch_id), shelf_id = NULL, rack_location_id = NULL
           WHERE id = $2`,
          [effectiveReturnBranchId, record.copy_id]
        );

        await client.query(
          `INSERT INTO circulation_events (tenant_id, circulation_id, actor_id, event_type)
           VALUES ($1, $2, $3, 'damaged')`,
          [tenantId, record.id, userId]
        );
      } else if (normalizedOutcome === 'lost') {
        updateResult = await client.query(
          `UPDATE circulation_records
           SET status = 'lost',
               returned_at = $1,
               lost_at = CURRENT_TIMESTAMP,
               returned_to = $2,
               fine_amount = $3,
               fine_paid = $4,
               fine_type = 'lost',
               fine_status = $5,
               remarks = $6,
               return_branch_id = $7
           WHERE id = $8
           RETURNING id, status, returned_at::date AS "returnDate", fine_amount AS "accruedFine", fine_paid AS "finePaid",
                     fine_type AS "fineType", fine_status AS "fineStatus", return_branch_id AS "returnBranchId"`,
          [
            returnDate ? new Date(returnDate) : new Date(),
            userId,
            currentTransactionFine,
            paidOnThisLoan,
            fineStatus,
            remarks || 'Item declared lost during return',
            effectiveReturnBranchId,
            record.id
          ]
        );

        await client.query(
          `UPDATE book_copies
           SET status = 'lost', condition = 'lost'
           WHERE id = $1`,
          [record.copy_id]
        );

        await client.query(
          `INSERT INTO circulation_events (tenant_id, circulation_id, actor_id, event_type)
           VALUES ($1, $2, $3, 'lost')`,
          [tenantId, record.id, userId]
        );
      } else {
        // Standard Returned
        updateResult = await client.query(
          `UPDATE circulation_records
           SET status = 'returned',
               returned_at = $1,
               returned_to = $2,
               fine_amount = $3,
               fine_paid = $4,
               fine_type = $5,
               fine_status = $6,
               remarks = $7,
               return_branch_id = $8
           WHERE id = $9
           RETURNING id, status, returned_at::date AS "returnDate", fine_amount AS "accruedFine", fine_paid AS "finePaid",
                     fine_type AS "fineType", fine_status AS "fineStatus", return_branch_id AS "returnBranchId"`,
          [
            returnDate ? new Date(returnDate) : new Date(),
            userId,
            currentTransactionFine,
            paidOnThisLoan,
            fineType,
            fineStatus,
            remarks || null,
            effectiveReturnBranchId,
            record.id
          ]
        );

        // Check for active hold reservations
        const resCheck = await client.query(
          `SELECT r.id, r.member_id, u.full_name AS "memberName", u.email
           FROM reservations r
           JOIN users u ON u.id = r.member_id
           WHERE r.book_id = $1 AND r.tenant_id = $2 AND r.status IN ('pending', 'approved')
             AND (r.pickup_branch_id IS NULL OR r.pickup_branch_id = $3)
           ORDER BY r.created_at ASC
           LIMIT 1
           FOR UPDATE OF r`,
          [record.bookId, tenantId, effectiveReturnBranchId]
        );

        if (resCheck.rows.length > 0) {
          const waitingRes = resCheck.rows[0];
          readyReservationId = waitingRes.id;

          await client.query(
            `UPDATE reservations
             SET status = 'ready', copy_id = $1, pickup_branch_id = $2
             WHERE id = $3`,
            [record.copy_id, effectiveReturnBranchId, waitingRes.id]
          );

          await client.query(
            `UPDATE book_copies
             SET status = 'reserved', condition = 'good', branch_id = $1, shelf_id = NULL, rack_location_id = NULL
             WHERE id = $2`,
            [effectiveReturnBranchId, record.copy_id]
          );

          await client.query(
            `INSERT INTO notifications (tenant_id, recipient_id, title, message, type, category, priority)
             VALUES ($1, $2, $3, $4, 'reservation', 'circulation', 'high')`,
            [
              tenantId,
              waitingRes.member_id,
              'Reserved Book Ready for Pickup',
              `Your reserved book "${record.bookTitle || 'Book'}" is now available for collection at the circulation desk.`
            ]
          );
        } else {
          if (effectiveReturnBranchId && effectiveReturnBranchId !== record.copyBranchId) {
            await client.query(
              `UPDATE book_copies SET status = 'available', condition = 'good', branch_id = $1, shelf_id = NULL, rack_location_id = NULL WHERE id = $2`,
              [effectiveReturnBranchId, record.copy_id]
            );
          } else {
            await client.query(
              `UPDATE book_copies SET status = 'available', condition = 'good' WHERE id = $1`,
              [record.copy_id]
            );
          }
        }

        await client.query(
          `INSERT INTO circulation_events (tenant_id, circulation_id, actor_id, event_type)
           VALUES ($1, $2, $3, 'return')`,
          [tenantId, record.id, userId]
        );
      }

      // Record fine payment in fine_payments table if paidToday > 0
      let receiptNumber = null;
      if (paidToday > 0) {
        receiptNumber = 'RCP-F-' + Math.floor(100000 + Math.random() * 900000);
        await client.query(
          `INSERT INTO fine_payments (tenant_id, circulation_id, member_id, amount, payment_type, payment_method, status, receipt_number, notes, created_by)
           VALUES ($1, $2, $3, $4, 'fine_payment', $5, $6, $7, $8, $9)`,
          [
            tenantId,
            record.id,
            record.member_id,
            paidOnThisLoan > 0 ? paidOnThisLoan : paidToday,
            paymentMethod || 'cash',
            fineStatus === 'paid' ? 'paid' : 'partially_paid',
            receiptNumber,
            `Fine settlement upon return (${normalizedOutcome})`,
            userId
          ]
        );

        await client.query(
          `INSERT INTO circulation_events (tenant_id, circulation_id, actor_id, event_type)
           VALUES ($1, $2, $3, 'fine_payment')`,
          [tenantId, record.id, userId]
        );

        // If excess paid applied to other unpaid loans of this member
        if (excessPaid > 0) {
          const otherUnpaid = await client.query(
            `SELECT id, fine_amount, fine_paid, COALESCE(waived_amount, 0) AS "waivedAmount"
             FROM circulation_records
             WHERE tenant_id = $1 AND member_id = $2 AND id != $3 AND (fine_amount - fine_paid - COALESCE(waived_amount, 0)) > 0
             ORDER BY issued_at ASC
             FOR UPDATE`,
            [tenantId, record.member_id, record.id]
          );

          let remainingExcess = excessPaid;
          for (const other of otherUnpaid.rows) {
            if (remainingExcess <= 0) break;
            const otherBalance = Math.max(0, parseFloat(other.fine_amount) - parseFloat(other.fine_paid) - parseFloat(other.waivedAmount));
            const applyAmt = Math.min(remainingExcess, otherBalance);
            const newOtherPaid = parseFloat(other.fine_paid) + applyAmt;
            const newOtherStatus = (newOtherPaid + parseFloat(other.waivedAmount)) >= parseFloat(other.fine_amount) ? 'paid' : 'partially_paid';

            await client.query(
              `UPDATE circulation_records SET fine_paid = $1, fine_status = $2 WHERE id = $3`,
              [newOtherPaid, newOtherStatus, other.id]
            );

            await client.query(
              `INSERT INTO fine_payments (tenant_id, circulation_id, member_id, amount, payment_type, payment_method, status, receipt_number, notes, created_by)
               VALUES ($1, $2, $3, $4, 'fine_payment', $5, $6, $7, $8, $9)`,
              [
                tenantId,
                other.id,
                record.member_id,
                applyAmt,
                paymentMethod || 'cash',
                newOtherStatus,
                receiptNumber,
                `Previous outstanding settlement from return transaction #${record.id}`,
                userId
              ]
            );

            remainingExcess -= applyAmt;
          }
        }
      }

      await client.query('COMMIT');

      // Audit Logging
      await logAction({
        tenantId,
        userId,
        action: normalizedOutcome === 'damaged' ? 'BOOK_RETURN_DAMAGED' : normalizedOutcome === 'lost' ? 'BOOK_MARKED_LOST' : 'BOOK_RETURN',
        resourceType: 'circulation_records',
        resourceId: record.id,
        details: {
          bookTitle: record.bookTitle,
          barcode: record.barcode,
          memberId: record.member_id,
          memberName: record.memberName,
          outcome: normalizedOutcome,
          daysBorrowed,
          daysOverdue,
          lateFine,
          lostCharge,
          damageCharge,
          currentTransactionFine,
          previousOutstanding,
          totalOutstanding,
          paidToday,
          totalRemainingBalance,
          paymentStatus,
          paymentMethod,
          receiptNumber
        },
        ipAddress
      });

      return {
        data: {
          ...updateResult.rows[0],
          bookTitle: record.bookTitle,
          bookAuthor: record.bookAuthor,
          memberName: record.memberName,
          barcode: record.barcode,
          outcome: normalizedOutcome,
          readyReservationId,
          breakdown: {
            issueDate: record.issued_at,
            dueDate: record.due_date,
            returnDate: retDateObj.toISOString().split('T')[0],
            daysBorrowed,
            daysOverdue,
            dailyFineRate,
            lateFine,
            lostCharge,
            damageCharge,
            currentTransactionFine,
            previousOutstanding,
            totalOutstanding,
            paidToday,
            paidOnThisLoan,
            remainingOnThisLoan,
            totalRemainingBalance,
            paymentStatus,
            receiptNumber
          }
        }
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async returnBook(params) {
    // If unified return parameters are passed, dispatch to processReturnTransaction
    if (params.outcome !== undefined || params.paidAmount !== undefined) {
      return this.processReturnTransaction(params);
    }

    const { tenantId, userId, circulationId, returnBranchId, returnStatus = 'returned', damageReason, damageFine, remarks, ipAddress } = params;
    return this.processReturnTransaction({
      tenantId,
      userId,
      circulationId,
      outcome: returnStatus,
      damageReason,
      damageFine,
      remarks,
      returnBranchId,
      ipAddress
    });
  }

  async markAsLost({ tenantId, userId, circulationId, replacementCharge, remarks, ipAddress }) {
    return this.processReturnTransaction({
      tenantId,
      userId,
      circulationId,
      outcome: 'lost',
      replacementCharge,
      remarks,
      ipAddress
    });
  }

  async markAsDamaged({ tenantId, userId, circulationId, damageFine = 0, damageReason = 'Physical damage reported', condition = 'damaged', remarks = '', ipAddress }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const recordResult = await client.query(
        `SELECT cr.id, cr.branch_id, cr.copy_id, cr.due_date, cr.status, cr.member_id, cr.fine_amount, cr.fine_paid,
                u.full_name AS "memberName", u.email AS "memberEmail",
                b.id AS "bookId", b.title AS "bookTitle", bc.barcode, bc.branch_id AS "copyBranchId"
         FROM circulation_records cr
         JOIN book_copies bc ON bc.id = cr.copy_id
         JOIN books b ON b.id = bc.book_id
         JOIN users u ON u.id = cr.member_id
         WHERE cr.id = $1 AND cr.tenant_id = $2
         FOR UPDATE OF cr`,
        [circulationId, tenantId]
      );

      if (recordResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return { error: 'RECORD_NOT_FOUND' };
      }

      const record = recordResult.rows[0];
      const parsedFine = Math.max(0, parseFloat(damageFine) || 0);
      const currentFine = parseFloat(record.fine_amount) || 0;
      const newTotalFine = (currentFine + parsedFine).toFixed(2);

      const updateResult = await client.query(
        `UPDATE circulation_records
         SET fine_amount = $1,
             fine_type = 'damaged',
             fine_status = CASE WHEN $1::numeric > COALESCE(fine_paid, 0) THEN 'pending' ELSE 'paid' END,
             damage_reason = $2,
             remarks = COALESCE(remarks, '') || ' | ' || $3::text
         WHERE id = $4
         RETURNING id, status, fine_amount AS "fineAmount", fine_type AS "fineType", fine_status AS "fineStatus", damage_reason AS "damageReason"`,
        [newTotalFine, damageReason, remarks || `Marked damage: ${damageReason} (Fine: ₹${parsedFine})`, record.id]
      );

      await client.query(
        `UPDATE book_copies
         SET status = 'damaged', condition = $1, notes = COALESCE(notes, '') || ' | Damaged: ' || $2::text
         WHERE id = $3`,
        [condition || 'damaged', damageReason, record.copy_id]
      );

      await client.query(
        `INSERT INTO circulation_events (tenant_id, circulation_id, actor_id, event_type)
         VALUES ($1, $2, $3, 'damaged')`,
        [tenantId, record.id, userId]
      );

      await client.query('COMMIT');

      await logAction({
        tenantId,
        userId,
        action: 'BOOK_MARKED_DAMAGED',
        resourceType: 'circulation_records',
        resourceId: record.id,
        details: { memberId: record.member_id, bookTitle: record.bookTitle, barcode: record.barcode, damageFine: parsedFine, damageReason, condition },
        ipAddress
      });

      return {
        data: {
          ...updateResult.rows[0],
          bookTitle: record.bookTitle,
          memberName: record.memberName,
          barcode: record.barcode
        }
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async waiveFine({ tenantId, userId, circulationId, amount, remarks, ipAddress }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const recordResult = await client.query(
        `SELECT cr.id, cr.fine_amount, cr.fine_paid, COALESCE(cr.waived_amount, 0) AS "waivedAmount",
                cr.member_id, cr.status, b.title AS "bookTitle", u.full_name AS "memberName"
         FROM circulation_records cr
         JOIN book_copies bc ON bc.id = cr.copy_id
         JOIN books b ON b.id = bc.book_id
         JOIN users u ON u.id = cr.member_id
         WHERE cr.id = $1 AND cr.tenant_id = $2
         FOR UPDATE OF cr`,
        [circulationId, tenantId]
      );

      if (recordResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return { error: 'RECORD_NOT_FOUND' };
      }

      const record = recordResult.rows[0];
      const fineAmount = parseFloat(record.fine_amount) || 0;
      const finePaid = parseFloat(record.fine_paid) || 0;
      const currentWaived = parseFloat(record.waivedAmount) || 0;
      const outstanding = Math.max(0, fineAmount - finePaid - currentWaived);

      if (outstanding <= 0) {
        await client.query('ROLLBACK');
        return { error: 'NO_OUTSTANDING_FINE' };
      }

      const waiveAmt = amount ? Math.min(parseFloat(amount), outstanding) : outstanding;
      if (waiveAmt <= 0) {
        await client.query('ROLLBACK');
        return { error: 'INVALID_WAIVE_AMOUNT' };
      }

      const newWaived = currentWaived + waiveAmt;
      const remainingBalance = Math.max(0, fineAmount - finePaid - newWaived);
      const newStatus = remainingBalance <= 0 ? 'waived' : 'partially_paid';

      const updateRes = await client.query(
        `UPDATE circulation_records
         SET waived_amount = $1, fine_status = $2, remarks = COALESCE(remarks, '') || ' | Fine waived ₹' || $3::text || ': ' || $4::text
         WHERE id = $5
         RETURNING id, fine_amount AS "totalFine", fine_paid AS "finePaid", waived_amount AS "waivedAmount", fine_status AS "fineStatus"`,
        [newWaived, newStatus, waiveAmt, remarks || 'Authorized fine waiver', record.id]
      );

      await client.query(
        `INSERT INTO circulation_events (tenant_id, circulation_id, actor_id, event_type)
         VALUES ($1, $2, $3, 'fine_waive')`,
        [tenantId, record.id, userId]
      );

      await client.query('COMMIT');

      await logAction({
        tenantId,
        userId,
        action: 'FINE_WAIVE',
        resourceType: 'circulation_records',
        resourceId: record.id,
        details: { waiveAmount: waiveAmt, remainingBalance, memberId: record.member_id, remarks },
        ipAddress
      });

      return {
        data: {
          ...updateRes.rows[0],
          balance: remainingBalance,
          bookTitle: record.bookTitle,
          memberName: record.memberName
        }
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async assessFine({ tenantId, userId, circulationId, fineAmount = 0, fineType = 'penalty', reason = 'Administrative fine assessment', remarks = '', ipAddress }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const recordResult = await client.query(
        `SELECT cr.id, cr.branch_id, cr.copy_id, cr.status, cr.member_id, cr.fine_amount, cr.fine_paid,
                u.full_name AS "memberName", b.title AS "bookTitle", bc.barcode
         FROM circulation_records cr
         JOIN book_copies bc ON bc.id = cr.copy_id
         JOIN books b ON b.id = bc.book_id
         JOIN users u ON u.id = cr.member_id
         WHERE cr.id = $1 AND cr.tenant_id = $2
         FOR UPDATE OF cr`,
        [circulationId, tenantId]
      );

      if (recordResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return { error: 'RECORD_NOT_FOUND' };
      }

      const record = recordResult.rows[0];
      const parsedAmount = parseFloat(fineAmount);
      if (isNaN(parsedAmount) || parsedAmount <= 0) {
        await client.query('ROLLBACK');
        return { error: 'INVALID_FINE_AMOUNT' };
      }

      const currentFine = parseFloat(record.fine_amount) || 0;
      const newTotalFine = (currentFine + parsedAmount).toFixed(2);

      const updateResult = await client.query(
        `UPDATE circulation_records
         SET fine_amount = $1,
             fine_type = $2,
             fine_status = 'pending',
             remarks = COALESCE(remarks, '') || ' | Fine assessed: ' || $3::text || ' (₹' || $4::text || ')'
         WHERE id = $5
         RETURNING id, status, fine_amount AS "fineAmount", fine_type AS "fineType", fine_status AS "fineStatus"`,
        [newTotalFine, fineType || 'penalty', reason, parsedAmount, record.id]
      );

      await client.query(
        `INSERT INTO circulation_events (tenant_id, circulation_id, actor_id, event_type)
         VALUES ($1, $2, $3, 'fine_assessed')`,
        [tenantId, record.id, userId]
      );

      await client.query('COMMIT');

      await logAction({
        tenantId,
        userId,
        action: 'FINE_ASSESSED',
        resourceType: 'circulation_records',
        resourceId: record.id,
        details: { memberId: record.member_id, bookTitle: record.bookTitle, barcode: record.barcode, fineAmount: parsedAmount, fineType, reason },
        ipAddress
      });

      return {
        data: {
          ...updateResult.rows[0],
          bookTitle: record.bookTitle,
          memberName: record.memberName,
          barcode: record.barcode
        }
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async renewBook({ tenantId, userId, circulationId, borrowDaysInput, ipAddress }) {
    const borrowDays = Math.max(1, Math.min(Number.parseInt(borrowDaysInput, 10) || 14, 90));
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const found = await client.query(
        `SELECT id FROM circulation_records WHERE id=$1 AND tenant_id=$2 AND status IN ('issued','overdue') FOR UPDATE`,
        [circulationId, tenantId]
      );
      if (!found.rows.length) {
        await client.query('ROLLBACK');
        return { error: 'RECORD_NOT_FOUND' };
      }

      const updated = await client.query(
        `UPDATE circulation_records SET due_date = GREATEST(due_date, CURRENT_DATE) + $1::int, status='issued' WHERE id=$2 RETURNING id, due_date AS "dueDate"`,
        [borrowDays, circulationId]
      );
      await client.query(
        `INSERT INTO circulation_events (tenant_id, circulation_id, actor_id, event_type) VALUES ($1,$2,$3,'renew')`,
        [tenantId, circulationId, userId]
      );
      await client.query('COMMIT');

      await logAction({
        tenantId,
        userId,
        action: 'BOOK_RENEW',
        resourceType: 'circulation_records',
        resourceId: circulationId,
        details: { borrowDays },
        ipAddress
      });

      return { data: updated.rows[0] };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async payFine({ tenantId, userId, circulationId, amount, paymentMethod = 'cash', notes = '', ipAddress }) {
    const paymentAmount = parseFloat(amount);
    if (!paymentAmount || paymentAmount <= 0) {
      return { error: 'INVALID_AMOUNT' };
    }

    await circulationRepository.ensureFinePaymentsTable();
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const recordResult = await client.query(
        `SELECT cr.id, cr.status, cr.due_date, cr.fine_amount, cr.fine_paid, COALESCE(cr.waived_amount, 0) AS "waivedAmount",
                cr.member_id, u.full_name AS "memberName", b.title AS "bookTitle",
                COALESCE(mp.fine_per_day, 2.00) AS "finePerDay"
         FROM circulation_records cr
         JOIN book_copies bc ON bc.id = cr.copy_id
         JOIN books b ON b.id = bc.book_id
         JOIN users u ON u.id = cr.member_id
         LEFT JOIN membership_plans mp ON mp.id = u.membership_plan_id
         WHERE cr.id = $1 AND cr.tenant_id = $2
         FOR UPDATE OF cr`,
        [circulationId, tenantId]
      );

      if (recordResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return { error: 'RECORD_NOT_FOUND' };
      }

      const record = recordResult.rows[0];

      const currentAccrued = (record.status === 'returned' || record.status === 'lost')
        ? parseFloat(record.fine_amount)
        : Math.max(0, (new Date().setHours(0,0,0,0) - new Date(record.due_date).setHours(0,0,0,0)) / 86400000) * parseFloat(record.finePerDay);

      const baselineFinePaise = Math.round(Math.max(parseFloat(record.fine_amount || 0), currentAccrued) * 100);
      const waivedPaise = Math.round((parseFloat(record.waivedAmount) || 0) * 100);
      const currentPaidPaise = Math.round((parseFloat(record.fine_paid) || 0) * 100);
      const maxPayablePaise = Math.max(0, baselineFinePaise - waivedPaise - currentPaidPaise);
      const paymentAmountPaise = Math.round(paymentAmount * 100);
      const actualPayPaise = Math.min(paymentAmountPaise, maxPayablePaise);
      const actualPay = actualPayPaise / 100;
      const newFinePaidPaise = currentPaidPaise + actualPayPaise;
      const newFinePaid = newFinePaidPaise / 100;
      const isFullySettled = (newFinePaidPaise + waivedPaise) >= baselineFinePaise;
      const baselineFine = baselineFinePaise / 100;
      const waived = waivedPaise / 100;

      const updateResult = await client.query(
        `UPDATE circulation_records
         SET fine_amount = $1, fine_paid = $2,
             fine_status = $3
         WHERE id = $4
         RETURNING id, fine_amount AS "totalFine", fine_paid AS "finePaid", waived_amount AS "waivedAmount", fine_status AS "fineStatus"`,
        [baselineFine, newFinePaid, isFullySettled ? 'paid' : 'partially_paid', record.id]
      );

      const receiptNumber = 'RCP-F-' + Math.floor(100000 + Math.random() * 900000);
      await client.query(
        `INSERT INTO fine_payments (tenant_id, circulation_id, member_id, amount, payment_type, payment_method, status, receipt_number, notes, created_by)
         VALUES ($1, $2, $3, $4, 'fine_payment', $5, $6, $7, $8, $9)`,
        [
          tenantId,
          record.id,
          record.member_id,
          actualPay,
          paymentMethod || 'cash',
          isFullySettled ? 'paid' : 'partially_paid',
          receiptNumber,
          notes || 'Fine installment collection',
          userId
        ]
      );

      await client.query(
        `INSERT INTO circulation_events (tenant_id, circulation_id, actor_id, event_type) VALUES ($1,$2,$3,'fine_payment')`,
        [tenantId, record.id, userId]
      );

      await client.query('COMMIT');

      await logAction({
        tenantId,
        userId,
        action: 'FINE_COLLECTED',
        resourceType: 'circulation_records',
        resourceId: record.id,
        details: {
          memberId: record.member_id,
          memberName: record.memberName,
          bookTitle: record.bookTitle,
          amountPaid: actualPay,
          newFinePaid,
          remaining: Math.max(0, baselineFine - waived - newFinePaid),
          paymentMethod,
          receiptNumber
        },
        ipAddress
      });

      const row = updateResult.rows[0];
      return {
        data: {
          ...row,
          accruedFine: Math.max(0, parseFloat(row.totalFine) - parseFloat(row.finePaid) - (parseFloat(row.waivedAmount) || 0)),
          receiptNumber,
          paymentMethod,
          actualPay
        }
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}

module.exports = new CirculationService();
