const bookCopiesRepository = require('./book-copies.repository');
const { logAction } = require('../../utils/audit');

/**
 * Book Copies Service
 * Single Responsibility: Business logic for book copies, barcode generation, inventory states, and audit logs.
 */
class BookCopiesService {
  async listCopies(tenantId, params) {
    const page = params.page || 1;
    const limit = params.limit || 50;
    const offset = (Math.max(parseInt(page, 10), 1) - 1) * Math.min(Math.max(parseInt(limit, 10), 1), 200);

    return bookCopiesRepository.listCopies(tenantId, {
      ...params,
      limit,
      offset
    });
  }

  async getCopy(id, tenantId) {
    return bookCopiesRepository.getCopyById(id, tenantId);
  }

  async createCopy(tenantId, userId, data, ip) {
    const generatedBarcode = data.barcode || `BC-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 900 + 100)}`;
    const copy = await bookCopiesRepository.createCopy(tenantId, {
      ...data,
      barcode: generatedBarcode
    });

    await logAction({
      tenantId,
      userId,
      action: 'BOOK_COPY_CREATE',
      resourceType: 'book_copies',
      resourceId: copy.id,
      details: { barcode: generatedBarcode, bookId: data.bookId },
      ipAddress: ip
    });

    return copy;
  }

  async updateCopy(id, tenantId, userId, data, ip) {
    const updated = await bookCopiesRepository.updateCopy(id, tenantId, data);
    if (updated) {
      await logAction({
        tenantId,
        userId,
        action: 'BOOK_COPY_UPDATE',
        resourceType: 'book_copies',
        resourceId: id,
        details: { condition: data.condition, status: data.status, branchId: data.branchId },
        ipAddress: ip
      });
    }
    return updated;
  }

  async updateStatus(id, tenantId, userId, { status, reason }, ip) {
    const autoCondition = status === 'damaged' ? 'damaged' : (status === 'lost' ? 'lost' : null);
    const updated = await bookCopiesRepository.updateCopyStatus(id, tenantId, status, autoCondition);

    if (updated) {
      await logAction({
        tenantId,
        userId,
        action: 'BOOK_COPY_STATUS_UPDATE',
        resourceType: 'book_copies',
        resourceId: id,
        details: { newStatus: status, reason },
        ipAddress: ip
      });
    }
    return updated;
  }

  async updateCondition(id, tenantId, userId, { condition, notes }, ip) {
    const autoStatus = condition === 'damaged' ? 'in_repair' : (condition === 'lost' ? 'lost' : null);
    const updated = await bookCopiesRepository.updateCopyCondition(id, tenantId, condition, autoStatus);

    if (updated) {
      await logAction({
        tenantId,
        userId,
        action: 'BOOK_COPY_CONDITION_UPDATE',
        resourceType: 'book_copies',
        resourceId: id,
        details: { newCondition: condition, notes },
        ipAddress: ip
      });
    }
    return updated;
  }

  async deleteCopy(id, tenantId, userId, ip) {
    const deleted = await bookCopiesRepository.deleteCopy(id, tenantId);
    if (deleted) {
      await logAction({
        tenantId,
        userId,
        action: 'BOOK_COPY_DELETE',
        resourceType: 'book_copies',
        resourceId: id,
        details: { barcode: deleted.barcode },
        ipAddress: ip
      });
    }
    return deleted;
  }

  generateBarcodes({ count = 1, prefix = 'LIB' }) {
    const countInt = Math.min(Math.max(parseInt(count, 10) || 1, 1), 500);
    const barcodes = [];
    const timestamp = Date.now().toString().slice(-6);
    for (let i = 0; i < countInt; i++) {
      const rand = Math.floor(Math.random() * 9000 + 1000);
      barcodes.push(`${prefix}-${timestamp}-${String(i + 1).padStart(3, '0')}-${rand}`);
    }

    return {
      generatedCount: barcodes.length,
      prefix,
      barcodes
    };
  }

  async getPrintSheetData(tenantId, data) {
    const rows = await bookCopiesRepository.getPrintSheetData(tenantId, data);
    return {
      printSheetId: `PRNT-${Date.now()}`,
      labels: rows,
      copiesToPrint: rows,
      totalCount: rows.length
    };
  }
}

module.exports = new BookCopiesService();
