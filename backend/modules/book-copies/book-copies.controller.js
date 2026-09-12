const bookCopiesService = require('./book-copies.service');

/**
 * Book Copies Controller
 * Single Responsibility: HTTP parameter extraction and response formatting for book copies.
 */
class BookCopiesController {
  async listCopies(req, res) {
    const { search, bookId, branchId, status, condition, page = 1, limit = 50 } = req.query;
    const isBranchScopedStaff = ['librarian', 'assistant_librarian'].includes(req.user?.role);
    const rawBranch = isBranchScopedStaff ? req.branchId : (branchId || req.branchId || null);
    const effectiveBranchId = (rawBranch && rawBranch !== 'all' && rawBranch !== 'undefined') ? rawBranch : null;

    try {
      const copies = await bookCopiesService.listCopies(req.tenantId, {
        search,
        bookId,
        effectiveBranchId,
        status,
        condition,
        page,
        limit
      });
      res.json(copies);
    } catch (err) {
      console.error('List book copies error:', err);
      res.status(500).json({ error: 'Internal server error fetching book copies' });
    }
  }

  async getCopy(req, res) {
    try {
      const copy = await bookCopiesService.getCopy(req.params.id, req.tenantId);
      if (!copy) {
        return res.status(404).json({ error: 'Book copy not found' });
      }
      res.json(copy);
    } catch (err) {
      console.error('Get book copy error:', err);
      res.status(500).json({ error: 'Internal server error fetching copy details' });
    }
  }

  async createCopy(req, res) {
    const { bookId, branchId, barcode, rfidTagId, condition, status, purchasePrice, rackLocationId } = req.body;
    if (!bookId || !branchId) {
      return res.status(400).json({ error: 'bookId and branchId are required' });
    }

    try {
      const copy = await bookCopiesService.createCopy(req.tenantId, req.user.userId, {
        bookId,
        branchId,
        barcode,
        rfidTagId,
        condition,
        status,
        purchasePrice,
        rackLocationId
      }, req.ip);
      res.status(201).json(copy);
    } catch (err) {
      if (err.code === '23505') {
        return res.status(409).json({ error: 'A copy with this barcode already exists' });
      }
      console.error('Create book copy error:', err);
      res.status(500).json({ error: 'Internal server error creating book copy' });
    }
  }

  async updateCopy(req, res) {
    const { condition, status, branchId, rackLocationId, purchasePrice, barcode } = req.body;
    try {
      const updated = await bookCopiesService.updateCopy(req.params.id, req.tenantId, req.user.userId, {
        condition,
        status,
        branchId,
        rackLocationId,
        purchasePrice,
        barcode
      }, req.ip);

      if (!updated) {
        return res.status(404).json({ error: 'Book copy not found' });
      }
      res.json(updated);
    } catch (err) {
      console.error('Update book copy error:', err);
      res.status(500).json({ error: 'Internal server error updating copy' });
    }
  }

  async updateStatus(req, res) {
    const { status, reason } = req.body;
    const VALID_STATUSES = ['available', 'issued', 'reserved', 'in_repair', 'lost', 'damaged', 'withdrawn'];
    if (!status || !VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${VALID_STATUSES.join(', ')}` });
    }

    try {
      const updated = await bookCopiesService.updateStatus(req.params.id, req.tenantId, req.user.userId, { status, reason }, req.ip);
      if (!updated) {
        return res.status(404).json({ error: 'Book copy not found' });
      }
      res.json(updated);
    } catch (err) {
      console.error('Update copy status error:', err);
      res.status(500).json({ error: 'Internal server error updating copy status' });
    }
  }

  async updateCondition(req, res) {
    const { condition, notes } = req.body;
    const VALID_CONDITIONS = ['new', 'good', 'damaged', 'lost'];
    if (!condition || !VALID_CONDITIONS.includes(condition)) {
      return res.status(400).json({ error: `condition must be one of: ${VALID_CONDITIONS.join(', ')}` });
    }

    try {
      const updated = await bookCopiesService.updateCondition(req.params.id, req.tenantId, req.user.userId, { condition, notes }, req.ip);
      if (!updated) {
        return res.status(404).json({ error: 'Book copy not found' });
      }
      res.json(updated);
    } catch (err) {
      console.error('Update copy condition error:', err);
      res.status(500).json({ error: 'Internal server error updating copy condition' });
    }
  }

  async deleteCopy(req, res) {
    try {
      const deleted = await bookCopiesService.deleteCopy(req.params.id, req.tenantId, req.user.userId, req.ip);
      if (!deleted) {
        return res.status(404).json({ error: 'Book copy not found' });
      }
      res.json({ message: 'Book copy deleted successfully' });
    } catch (err) {
      console.error('Delete book copy error:', err);
      res.status(500).json({ error: 'Internal server error deleting copy' });
    }
  }

  generateBarcodes(req, res) {
    const { count = 1, prefix = 'LIB' } = req.body;
    const result = bookCopiesService.generateBarcodes({ count, prefix });
    res.json(result);
  }

  async printBarcodes(req, res) {
    const { copyIds, barcodes } = req.body;
    try {
      const result = await bookCopiesService.getPrintSheetData(req.tenantId, { copyIds, barcodes });
      res.json(result);
    } catch (err) {
      console.error('Print barcode error:', err);
      res.status(500).json({ error: 'Internal server error generating print payload' });
    }
  }
}

module.exports = new BookCopiesController();
