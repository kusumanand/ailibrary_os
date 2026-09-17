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
      const returnBranchId = req.body?.returnBranchId || req.branchId || null;
      const result = await circulationService.returnBook({
        tenantId: req.tenantId,
        userId: req.user.userId,
        circulationId: req.params.id,
        returnBranchId,
        ipAddress: req.ip
      });

      if (result.error === 'RECORD_NOT_FOUND') {
        return res.status(404).json({ error: 'Circulation record not found' });
      }
      if (result.error === 'ALREADY_RETURNED') {
        return res.status(409).json({ error: 'This book has already been returned' });
      }

      res.json(result.data);
    } catch (err) {
      console.error('Return book error:', err);
      res.status(500).json({ error: 'Internal server error while returning book' });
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
    const { amount } = req.body;
    try {
      const result = await circulationService.payFine({
        tenantId: req.tenantId,
        userId: req.user.userId,
        circulationId: req.params.id,
        amount,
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
