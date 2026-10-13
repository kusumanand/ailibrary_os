const circulationService = require('./circulation.service');

/**
 * Circulation Controller
 * Single Responsibility: Request extraction, HTTP status codes, error handling, and response formatting.
 */
class CirculationController {
  async getMyBorrowed(req, res) {
    try {
      const rows = await circulationService.getMyBorrowed(req.tenantId, req.user.userId);
      res.json(rows);
    } catch (err) {
      console.error('Get my borrowed error:', err);
      res.status(500).json({ error: 'Internal server error while fetching borrowed books' });
    }
  }

  async getMyHistory(req, res) {
    try {
      const rows = await circulationService.getMyHistory(req.tenantId, req.user.userId);
      res.json(rows);
    } catch (err) {
      console.error('Get my history error:', err);
      res.status(500).json({ error: 'Internal server error while fetching borrowing history' });
    }
  }

  async getMyFines(req, res) {
    try {
      const rows = await circulationService.getMyFines(req.tenantId, req.user.userId);
      res.json(rows);
    } catch (err) {
      console.error('Get my fines error:', err);
      res.status(500).json({ error: 'Internal server error while fetching fines' });
    }
  }

  async listCirculation(req, res) {
    try {
      const rawBranch = req.query.branchId || req.branchId || null;
      const branchId = (rawBranch && rawBranch !== 'all' && rawBranch !== 'undefined') ? rawBranch : null;
      const rows = await circulationService.listCirculation(req.tenantId, branchId);
      res.json(rows);
    } catch (err) {
      console.error('List circulation error:', err);
      res.status(500).json({ error: 'Internal server error while listing circulation records' });
    }
  }

  async getOverdue(req, res) {
    try {
      const rawBranch = req.query.branchId || req.branchId || null;
      const branchId = (rawBranch && rawBranch !== 'all' && rawBranch !== 'undefined') ? rawBranch : null;
      const rows = await circulationService.getOverdue(req.tenantId, branchId);
      res.json(rows);
    } catch (err) {
      console.error('Get overdue circulation error:', err);
      res.status(500).json({ error: 'Internal server error fetching overdue loans' });
    }
  }

  async getMemberCirculation(req, res) {
    try {
      const rows = await circulationService.getMemberCirculation(req.tenantId, req.params.memberId);
      res.json(rows);
    } catch (err) {
      console.error('Get member circulation error:', err);
      res.status(500).json({ error: 'Internal server error fetching member circulation history' });
    }
  }

  async getReturnDetails(req, res) {
    try {
      const result = await circulationService.getReturnDetails({
        tenantId: req.tenantId,
        circulationId: req.params.id
      });

      if (result.error === 'RECORD_NOT_FOUND') {
        return res.status(404).json({ error: 'Circulation record not found' });
      }

      res.json(result.data);
    } catch (err) {
      console.error('Get return details error:', err);
      res.status(500).json({ error: 'Internal server error fetching return transaction details' });
    }
  }

  async getFinePayments(req, res) {
    try {
      const payments = await circulationService.getFinePayments({
        tenantId: req.tenantId,
        circulationId: req.params.id
      });
      res.json(payments);
    } catch (err) {
      console.error('Get fine payments error:', err);
      res.status(500).json({ error: 'Internal server error fetching payment history' });
    }
  }

  async processReturnTransaction(req, res) {
    try {
      const {
        outcome,
        returnStatus,
        returnDate,
        damageSeverity,
        damageReason,
        damageFine,
        replacementCharge,
        remarks,
        paidAmount,
        paymentMethod
      } = req.body || {};

      const returnBranchId = req.body?.returnBranchId || req.branchId || null;

      const result = await circulationService.processReturnTransaction({
        tenantId: req.tenantId,
        userId: req.user.userId,
        circulationId: req.params.id,
        outcome: outcome || returnStatus || 'returned',
        returnDate,
        damageSeverity,
        damageReason,
        damageFine,
        replacementCharge,
        remarks,
        paidAmount,
        paymentMethod,
        returnBranchId,
        ipAddress: req.ip
      });

      if (result.error === 'RECORD_NOT_FOUND') {
        return res.status(404).json({ error: 'Circulation record not found' });
      }
      if (result.error === 'ALREADY_PROCESSED' || result.error === 'ALREADY_RETURNED') {
        return res.status(409).json({ error: 'This circulation record has already been returned or marked as lost' });
      }
      if (result.error === 'INVALID_PAYMENT_AMOUNT') {
        return res.status(400).json({ error: result.message || 'Invalid payment amount' });
      }
      if (result.error === 'PAYMENT_EXCEEDS_OUTSTANDING') {
        return res.status(400).json({ error: result.message || 'Payment amount exceeds outstanding balance' });
      }

      res.json(result.data);
    } catch (err) {
      console.error('Process return transaction error:', err);
      res.status(500).json({ error: 'Internal server error while processing return transaction' });
    }
  }

  async issueBook(req, res) {
    const { barcode, copyId, rfidTag, memberId, borrowDays, holidayAware, branchId } = req.body;

    if ((!barcode && !copyId && !rfidTag) || !memberId) {
      return res.status(400).json({ error: 'Book identification (barcode, copyId, or rfidTag) and memberId are required' });
    }

    try {
      const effectiveBranchId = req.branchId || (branchId && branchId !== 'all' ? branchId : null);
      const result = await circulationService.issueBook({
        tenantId: req.tenantId,
        userId: req.user.userId,
        barcode,
        copyId,
        rfidTag,
        memberId,
        borrowDays,
        holidayAware,
        branchId: effectiveBranchId,
        ipAddress: req.ip
      });

      if (result.error === 'COPY_NOT_FOUND') {
        return res.status(404).json({ error: 'No book copy found with that identification' });
      }
      if (result.error === 'COPY_NOT_AVAILABLE') {
        return res.status(409).json({ error: `Copy is not available (current status: ${result.status})` });
      }
      if (result.error === 'BRANCH_MISMATCH') {
        return res.status(403).json({ error: result.message || 'Copy belongs to another branch and cannot be issued from this branch' });
      }
      if (result.error === 'RFID_MISMATCH') {
        return res.status(400).json({ error: result.message || 'RFID tag does not match the selected physical book copy' });
      }
      if (result.error === 'RFID_REQUIRED') {
        return res.status(400).json({ error: result.message || 'RFID tag is required for this book copy' });
      }
      if (result.error === 'MEMBER_NOT_FOUND') {
        return res.status(404).json({ error: 'Member not found' });
      }

      res.status(201).json(result.data);
    } catch (err) {
      console.error('Issue book error:', err);
      res.status(500).json({ error: 'Internal server error while issuing book' });
    }
  }

  async returnBook(req, res) {
    try {
      const { returnStatus, outcome, damageReason, damageFine, replacementCharge, remarks, paidAmount, paymentMethod } = req.body || {};
      const returnBranchId = req.body?.returnBranchId || req.branchId || null;
      const result = await circulationService.returnBook({
        tenantId: req.tenantId,
        userId: req.user.userId,
        circulationId: req.params.id,
        returnBranchId,
        returnStatus: outcome || returnStatus,
        outcome: outcome || returnStatus,
        damageReason,
        damageFine,
        replacementCharge,
        remarks,
        paidAmount,
        paymentMethod,
        ipAddress: req.ip
      });

      if (result.error === 'RECORD_NOT_FOUND') {
        return res.status(404).json({ error: 'Circulation record not found' });
      }
      if (result.error === 'ALREADY_PROCESSED' || result.error === 'ALREADY_RETURNED') {
        return res.status(409).json({ error: 'This circulation record has already been returned or marked as lost' });
      }
      if (result.error === 'INVALID_PAYMENT_AMOUNT' || result.error === 'PAYMENT_EXCEEDS_OUTSTANDING') {
        return res.status(400).json({ error: result.message || 'Invalid payment amount' });
      }

      res.json(result.data);
    } catch (err) {
      console.error('Return book error:', err);
      res.status(500).json({ error: 'Internal server error while returning book' });
    }
  }

  async markAsLost(req, res) {
    try {
      const { replacementCharge, remarks } = req.body || {};
      const result = await circulationService.markAsLost({
        tenantId: req.tenantId,
        userId: req.user.userId,
        circulationId: req.params.id,
        replacementCharge,
        remarks,
        ipAddress: req.ip
      });

      if (result.error === 'RECORD_NOT_FOUND') {
        return res.status(404).json({ error: 'Circulation record not found' });
      }
      if (result.error === 'ALREADY_MARKED_LOST' || result.error === 'ALREADY_PROCESSED') {
        return res.status(409).json({ error: 'This book loan has already been marked as lost' });
      }
      if (result.error === 'ALREADY_RETURNED') {
        return res.status(409).json({ error: 'This book has already been returned' });
      }

      res.json(result.data);
    } catch (err) {
      console.error('Mark as lost error:', err);
      res.status(500).json({ error: 'Internal server error while marking book as lost' });
    }
  }

  async markAsDamaged(req, res) {
    try {
      const { damageFine, damageReason, condition, remarks } = req.body || {};
      const result = await circulationService.markAsDamaged({
        tenantId: req.tenantId,
        userId: req.user.userId,
        circulationId: req.params.id,
        damageFine,
        damageReason,
        condition,
        remarks,
        ipAddress: req.ip
      });

      if (result.error === 'RECORD_NOT_FOUND') {
        return res.status(404).json({ error: 'Circulation record not found' });
      }

      res.json(result.data);
    } catch (err) {
      console.error('Mark as damaged error:', err);
      res.status(500).json({ error: 'Internal server error while marking book as damaged' });
    }
  }

  async assessFine(req, res) {
    try {
      const { fineAmount, amount, fineType, reason, remarks } = req.body || {};
      const result = await circulationService.assessFine({
        tenantId: req.tenantId,
        userId: req.user.userId,
        circulationId: req.params.id,
        fineAmount: fineAmount !== undefined ? fineAmount : amount,
        fineType,
        reason,
        remarks,
        ipAddress: req.ip
      });

      if (result.error === 'RECORD_NOT_FOUND') {
        return res.status(404).json({ error: 'Circulation record not found' });
      }
      if (result.error === 'INVALID_FINE_AMOUNT') {
        return res.status(400).json({ error: 'Fine amount must be a positive number' });
      }

      res.json(result.data);
    } catch (err) {
      console.error('Assess fine error:', err);
      res.status(500).json({ error: 'Internal server error while assessing fine' });
    }
  }

  async waiveFine(req, res) {
    const { amount, waiveAmount, remarks, reason, notes } = req.body || {};
    try {
      const result = await circulationService.waiveFine({
        tenantId: req.tenantId,
        userId: req.user.userId,
        circulationId: req.params.id,
        amount: amount !== undefined ? amount : waiveAmount,
        remarks: remarks || reason || notes,
        ipAddress: req.ip
      });

      if (result.error === 'RECORD_NOT_FOUND') {
        return res.status(404).json({ error: 'Circulation record not found' });
      }
      if (result.error === 'NO_OUTSTANDING_FINE') {
        return res.status(400).json({ error: 'There is no outstanding fine balance to waive on this record' });
      }
      if (result.error === 'INVALID_WAIVE_AMOUNT') {
        return res.status(400).json({ error: 'Waive amount must be a positive number' });
      }

      res.json(result.data);
    } catch (err) {
      console.error('Waive fine error:', err);
      res.status(500).json({ error: 'Internal server error while waiving fine' });
    }
  }

  async renewBook(req, res) {
    try {
      const result = await circulationService.renewBook({
        tenantId: req.tenantId,
        userId: req.user.userId,
        circulationId: req.params.id,
        borrowDaysInput: req.body.borrowDays,
        ipAddress: req.ip
      });

      if (result.error === 'RECORD_NOT_FOUND') {
        return res.status(404).json({ error: 'Active circulation record not found' });
      }

      res.json(result.data);
    } catch (err) {
      console.error('Renew error:', err);
      res.status(500).json({ error: 'Internal server error while renewing book' });
    }
  }

  async payFine(req, res) {
    const { amount, paymentMethod, notes } = req.body || {};
    try {
      const result = await circulationService.payFine({
        tenantId: req.tenantId,
        userId: req.user.userId,
        circulationId: req.params.id,
        amount,
        paymentMethod,
        notes,
        ipAddress: req.ip
      });

      if (result.error === 'INVALID_AMOUNT') {
        return res.status(400).json({ error: 'amount must be a positive number' });
      }
      if (result.error === 'RECORD_NOT_FOUND') {
        return res.status(404).json({ error: 'Circulation record not found' });
      }

      res.json(result.data);
    } catch (err) {
      console.error('Pay fine error:', err);
      res.status(500).json({ error: 'Internal server error while paying fine' });
    }
  }
}

module.exports = new CirculationController();
