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

  async returnBook({ tenantId, userId, circulationId, returnBranchId, ipAddress }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const recordResult = await client.query(
        `SELECT cr.id, cr.branch_id, cr.copy_id, cr.due_date, cr.status, cr.member_id, u.full_name AS "memberName",
                b.title AS "bookTitle", COALESCE(mp.fine_per_day, 2.00) AS "finePerDay", bc.branch_id AS "copyBranchId"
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
      if (record.status === 'returned') {
        await client.query('ROLLBACK');
        return { error: 'ALREADY_RETURNED' };
      }

      const effectiveReturnBranchId = returnBranchId || record.branch_id || record.copyBranchId;

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const dueDate = new Date(record.due_date);
      dueDate.setHours(0, 0, 0, 0);
      const daysOverdue = Math.max(0, Math.round((today - dueDate) / 86400000));
      const finalFine = (daysOverdue * parseFloat(record.finePerDay)).toFixed(2);

      const updateResult = await client.query(
        `UPDATE circulation_records
         SET status = 'returned', returned_at = CURRENT_TIMESTAMP, returned_to = $1, fine_amount = $2, return_branch_id = $3
         WHERE id = $4
         RETURNING id, status, returned_at::date AS "returnDate", fine_amount AS "accruedFine", return_branch_id AS "returnBranchId"`,
        [userId, finalFine, effectiveReturnBranchId, record.id]
      );

      // Relocate copy to return branch if different and clear shelf assignment
      if (effectiveReturnBranchId && effectiveReturnBranchId !== record.copyBranchId) {
        await client.query(
          `UPDATE book_copies SET status = 'available', branch_id = $1, shelf_id = NULL, rack_location_id = NULL WHERE id = $2`,
          [effectiveReturnBranchId, record.copy_id]
        );
      } else {
        await client.query(
          `UPDATE book_copies SET status = 'available' WHERE id = $1`,
          [record.copy_id]
        );
      }

      await client.query(
        `INSERT INTO circulation_events (tenant_id, circulation_id, actor_id, event_type)
         VALUES ($1, $2, $3, 'return')`,
        [tenantId, record.id, userId]
      );

      await client.query('COMMIT');

      // Async Non-blocking Communication Dispatch
      communicationService.emitEvent('BOOK_RETURNED', {
        tenantId,
        userId: record.member_id,
        eventId: `evt_return_${record.id}`,
        category: 'circulation',
        variables: {
          book_title: record.bookTitle
        }
      });

      await logAction({
        tenantId,
        userId,
        action: 'BOOK_RETURN',
        resourceType: 'circulation_records',
        resourceId: record.id,
        details: { fine: finalFine, issueBranchId: record.branch_id, returnBranchId: effectiveReturnBranchId },
        ipAddress
      });

      return {
        data: {
          ...updateResult.rows[0],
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

  async payFine({ tenantId, userId, circulationId, amount, ipAddress }) {
    const paymentAmount = parseFloat(amount);
    if (!paymentAmount || paymentAmount <= 0) {
      return { error: 'INVALID_AMOUNT' };
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const recordResult = await client.query(
        `SELECT cr.id, cr.status, cr.due_date, cr.fine_amount, cr.fine_paid,
                COALESCE(mp.fine_per_day, 2.00) AS "finePerDay"
         FROM circulation_records cr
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

      const currentAccrued = record.status === 'returned'
        ? parseFloat(record.fine_amount)
        : Math.max(0, (new Date().setHours(0,0,0,0) - new Date(record.due_date).setHours(0,0,0,0)) / 86400000) * parseFloat(record.finePerDay);

      const baselineFine = Math.max(parseFloat(record.fine_amount), currentAccrued);
      const newFinePaid = Math.min(baselineFine, parseFloat(record.fine_paid) + paymentAmount);

      const updateResult = await client.query(
        `UPDATE circulation_records
         SET fine_amount = $1, fine_paid = $2
         WHERE id = $3
         RETURNING id, fine_amount AS "totalFine", fine_paid AS "finePaid"`,
        [baselineFine, newFinePaid, record.id]
      );

      const row = updateResult.rows[0];
      await client.query(
        `INSERT INTO circulation_events (tenant_id, circulation_id, actor_id, event_type) VALUES ($1,$2,$3,'fine_payment')`,
        [tenantId, record.id, userId]
      );
      await client.query('COMMIT');

      return {
        data: {
          ...row,
          accruedFine: parseFloat(row.totalFine) - parseFloat(row.finePaid)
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
