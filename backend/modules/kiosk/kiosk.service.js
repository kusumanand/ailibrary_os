const bcrypt = require('bcryptjs');
const pool = require('../../db/pool');
const { logAction } = require('../../utils/audit');
const repository = require('./kiosk.repository');
const { calculateSmartDueDate, getKioskContext } = require('./kiosk.helpers');

/**
 * KioskService
 * Single Responsibility: Business logic, domain rules, transactions, and audit logging for self-service kiosk.
 */
class KioskService {
  async startSession(req) {
    const { tenantId, branchId } = await getKioskContext(req);
    if (!tenantId || !branchId) {
      const error = new Error('Library branch configuration not found for kiosk');
      error.status = 404;
      throw error;
    }

    const branchInfo = await repository.getBranchInfo(branchId, tenantId);
    if (!branchInfo) {
      const error = new Error('Kiosk branch context not found');
      error.status = 404;
      throw error;
    }

    return {
      sessionId: `KSESSION-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      tenantId,
      branchId: branchInfo.id,
      branchName: branchInfo.branchName,
      branchCode: branchInfo.branchCode,
      tenantName: branchInfo.tenantName,
      serverTime: new Date().toISOString()
    };
  }

  async identifyMember(searchKey, req) {
    if (!searchKey) {
      const error = new Error('Please enter or scan a valid Member ID / Card barcode');
      error.status = 400;
      throw error;
    }

    const { tenantId } = await getKioskContext(req);
    const member = await repository.findMemberForIdentification(searchKey, tenantId);

    if (!member) {
      const error = new Error('Library member account not found. Please verify Member ID or check with librarian.');
      error.status = 404;
      error.code = 'MEMBER_NOT_FOUND';
      throw error;
    }

    if (!member.isActive) {
      const error = new Error('Member account is currently inactive or suspended. Please see staff.');
      error.status = 403;
      error.code = 'ACCOUNT_INACTIVE';
      throw error;
    }

    const currentlyIssued = parseInt(member.currentlyIssued, 10) || 0;
    const maxBorrowBooks = parseInt(member.maxBorrowBooks, 10) || 5;
    const pendingFine = parseFloat(member.pendingFine) || 0;

    const canBorrow = currentlyIssued < maxBorrowBooks && pendingFine <= 50;

    return {
      memberId: member.id,
      name: member.name,
      email: member.email,
      planName: member.planName || 'Standard Membership',
      currentlyIssued,
      maxBorrowBooks,
      remainingLimit: Math.max(maxBorrowBooks - currentlyIssued, 0),
      pendingFine,
      canBorrow,
      restrictionReason: !canBorrow
        ? (currentlyIssued >= maxBorrowBooks ? `Reached borrowing limit of ${maxBorrowBooks} books` : `Outstanding fine of ₹${pendingFine} must be cleared`)
        : null
    };
  }

  async scanBarcode(barcode, req) {
    if (!barcode || !barcode.trim()) {
      const error = new Error('Barcode is required');
      error.status = 400;
      throw error;
    }

    const { tenantId } = await getKioskContext(req);
    const item = await repository.findCopyByBarcodeWithLocation(barcode.trim(), tenantId);

    if (!item) {
      const error = new Error('Scanned barcode was not found in your library catalog.');
      error.status = 404;
      error.code = 'BARCODE_NOT_FOUND';
      throw error;
    }

    return {
      ...item,
      isAvailable: item.status === 'available',
      dueInDays: item.dueDate ? Math.ceil((new Date(item.dueDate) - new Date()) / (1000 * 60 * 60 * 24)) : null
    };
  }

  async issueBooks({ memberId, barcodes, borrowDays, staffOverrideBy, req }) {
    if (!memberId || !barcodes || !Array.isArray(barcodes) || barcodes.length === 0) {
      const error = new Error('memberId and array of barcodes are required');
      error.status = 400;
      throw error;
    }

    const client = await pool.connect();
    try {
      const { tenantId, branchId } = await getKioskContext(req);

      await client.query('BEGIN');

      const member = await repository.findMemberForIssue(client, memberId, tenantId);
      if (!member) {
        await client.query('ROLLBACK');
        const error = new Error('Member account not found');
        error.status = 404;
        throw error;
      }

      const currentCount = parseInt(member.currentlyIssued, 10) || 0;
      const maxLimit = parseInt(member.maxBorrowBooks, 10) || 5;

      if (!staffOverrideBy && (currentCount + barcodes.length > maxLimit)) {
        await client.query('ROLLBACK');
        const error = new Error(`Issuing ${barcodes.length} books would exceed maximum limit of ${maxLimit} (Currently issued: ${currentCount}).`);
        error.status = 409;
        error.code = 'BORROW_LIMIT_EXCEEDED';
        throw error;
      }

      const dueDate = calculateSmartDueDate(borrowDays || 14);
      const issuedItems = [];

      for (const code of barcodes) {
        const copy = await repository.findCopyForUpdate(client, code.trim(), tenantId);
        if (!copy) {
          await client.query('ROLLBACK');
          const error = new Error(`Barcode ${code} not found in catalog.`);
          error.status = 404;
          throw error;
        }

        if (copy.status !== 'available' && !staffOverrideBy) {
          await client.query('ROLLBACK');
          const error = new Error(`Book "${copy.bookTitle}" (${code}) is currently unavailable (Status: ${copy.status}).`);
          error.status = 409;
          throw error;
        }

        const circRecord = await repository.insertCirculationRecord(client, {
          tenantId,
          branchId: copy.branch_id || branchId,
          copyId: copy.id,
          memberId,
          issuedBy: staffOverrideBy || memberId,
          dueDate,
          staffOverrideBy: staffOverrideBy || null
        });

        await repository.updateCopyStatus(client, copy.id, 'issued');

        issuedItems.push({
          circulationId: circRecord.id,
          copyId: copy.id,
          barcode: copy.barcode,
          bookTitle: copy.bookTitle,
          bookAuthor: copy.bookAuthor,
          issueDate: circRecord.issueDate,
          dueDate: circRecord.dueDate
        });
      }

      await client.query('COMMIT');

      // Dispatch Notification
      repository.dispatchIssueNotification({ tenantId, memberId, dueDate, issuedCount: issuedItems.length });

      await logAction({
        tenantId,
        userId: staffOverrideBy || memberId,
        action: 'KIOSK_BOOK_ISSUE',
        resourceType: 'circulation_records',
        resourceId: memberId,
        details: { count: issuedItems.length, barcodes, staffOverride: Boolean(staffOverrideBy) },
        ipAddress: req.ip
      });

      return {
        transactionId: `TXN-ISSUE-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
        memberName: member.name,
        issuedCount: issuedItems.length,
        items: issuedItems
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async returnBooks({ barcodes, condition, staffOverrideBy, req }) {
    if (!barcodes || !Array.isArray(barcodes) || barcodes.length === 0) {
      const error = new Error('Array of barcodes is required for return');
      error.status = 400;
      throw error;
    }

    const client = await pool.connect();
    try {
      const { tenantId } = await getKioskContext(req);

      await client.query('BEGIN');

      const returnedItems = [];
      let totalFineCalculated = 0;

      for (const code of barcodes) {
        const item = await repository.findCopyForReturn(client, code.trim(), tenantId);
        if (!item) {
          await client.query('ROLLBACK');
          const error = new Error(`Barcode ${code} not found in library database.`);
          error.status = 404;
          throw error;
        }

        if (!item.circulationId) {
          await client.query('ROLLBACK');
          const error = new Error(`Book "${item.bookTitle}" (${code}) is not currently marked as issued.`);
          error.status = 409;
          throw error;
        }

        // Calculate Fine (₹5 per day overdue)
        const dueDate = new Date(item.dueDate);
        const today = new Date();
        const diffTime = today - dueDate;
        const overdueDays = diffTime > 0 ? Math.ceil(diffTime / (1000 * 60 * 60 * 24)) : 0;
        const fineAmount = overdueDays > 0 ? overdueDays * 5 : 0;

        totalFineCalculated += fineAmount;

        const returnStatus = condition === 'damaged' ? 'damaged' : 'available';

        await repository.closeCirculationRecord(client, {
          fineAmount,
          circulationId: item.circulationId,
          tenantId
        });

        await repository.updateCopyReturnStatus(client, {
          status: returnStatus,
          condition,
          copyId: item.copyId
        });

        returnedItems.push({
          copyId: item.copyId,
          barcode: item.barcode,
          bookTitle: item.bookTitle,
          memberName: item.memberName,
          issueDate: item.issueDate,
          dueDate: item.dueDate,
          returnDate: new Date().toISOString().split('T')[0],
          overdueDays,
          fineAmount
        });
      }

      await client.query('COMMIT');

      // Dispatch Notification
      for (const item of returnedItems) {
        repository.dispatchReturnNotification({
          tenantId,
          memberName: item.memberName,
          bookTitle: item.bookTitle,
          fineAmount: item.fineAmount
        });
      }

      await logAction({
        tenantId,
        userId: staffOverrideBy || null,
        action: 'KIOSK_BOOK_RETURN',
        resourceType: 'circulation_records',
        resourceId: barcodes.join(','),
        details: { count: returnedItems.length, totalFine: totalFineCalculated },
        ipAddress: req.ip
      });

      return {
        transactionId: `TXN-RETURN-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
        returnedCount: returnedItems.length,
        totalFine: totalFineCalculated,
        items: returnedItems
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async renewBook({ barcode, memberId, req }) {
    if (!barcode || !memberId) {
      const error = new Error('barcode and memberId are required for renewal');
      error.status = 400;
      throw error;
    }

    const { tenantId } = await getKioskContext(req);
    const item = await repository.findActiveLoanForRenew(barcode.trim(), memberId, tenantId);

    if (!item) {
      const error = new Error('Active loan record not found for this member and barcode.');
      error.status = 404;
      throw error;
    }

    const newDueDate = calculateSmartDueDate(14);
    await repository.updateLoanDueDate(item.id, newDueDate, tenantId);

    await logAction({
      tenantId,
      userId: memberId,
      action: 'KIOSK_BOOK_RENEW',
      resourceType: 'circulation_records',
      resourceId: item.id,
      details: { barcode, newDueDate },
      ipAddress: req.ip
    });

    return {
      transactionId: `TXN-RENEW-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      bookTitle: item.bookTitle,
      barcode: barcode.trim(),
      newDueDate
    };
  }

  async getMemberLoans(memberId, req) {
    if (!memberId) {
      const error = new Error('memberId query parameter is required');
      error.status = 400;
      throw error;
    }

    const { tenantId } = await getKioskContext(req);
    return repository.getMemberActiveLoans(memberId, tenantId);
  }

  async searchCatalog(search, req) {
    const { tenantId } = await getKioskContext(req);
    return repository.searchCatalogFast(search, tenantId);
  }

  async staffOverride({ email, password, req }) {
    if (!email || !password) {
      const error = new Error('Email and password are required for staff override');
      error.status = 400;
      throw error;
    }

    const { tenantId } = await getKioskContext(req);
    const user = await repository.findStaffForOverride(email.trim(), tenantId);

    if (!user) {
      const error = new Error('Invalid staff credentials or insufficient privileges for override.');
      error.status = 401;
      throw error;
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      const error = new Error('Invalid staff credentials.');
      error.status = 401;
      throw error;
    }

    await logAction({
      tenantId,
      userId: user.id,
      action: 'KIOSK_STAFF_OVERRIDE',
      resourceType: 'kiosk',
      resourceId: user.id,
      details: { staffName: user.name, role: user.role },
      ipAddress: req.ip
    });

    return {
      authorized: true,
      staffId: user.id,
      staffName: user.name,
      role: user.role
    };
  }
}

module.exports = new KioskService();
