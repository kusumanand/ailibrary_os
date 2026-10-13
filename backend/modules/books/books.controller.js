const booksService = require('./books.service');
const {
  bookCreateSchema,
  bookUpdateSchema,
  copyAddSchema,
  copyUpdateSchema
} = require('./books.validators');

/**
 * Books Controller
 * Single Responsibility: Request extraction, validation dispatching, status codes & serialization.
 */
class BooksController {
  async getDashboard(req, res) {
    try {
      const rawBranch = req.query.branchId || req.branchId || null;
      const branchId = (rawBranch && rawBranch !== 'all' && rawBranch !== 'undefined') ? rawBranch : null;
      const metrics = await booksService.getDashboardMetrics(req.tenantId, branchId);
      res.json(metrics);
    } catch (err) {
      console.error('Book catalog dashboard error:', err);
      res.status(500).json({ error: 'Internal server error fetching book catalog metrics' });
    }
  }

  async lookupBarcode(req, res) {
    try {
      const copy = await booksService.lookupBarcode(req.tenantId, req.params.barcode);
      if (!copy) {
        return res.status(404).json({ code: 'BARCODE_NOT_FOUND', error: 'Barcode not found in your library catalog' });
      }
      res.json(copy);
    } catch (err) {
      console.error('Barcode lookup error:', err);
      res.status(500).json({ error: 'Internal server error executing barcode lookup' });
    }
  }

  async lookupCopy(req, res) {
    return this.lookupBarcode(req, res);
  }

  async updateCopy(req, res) {
    const parsed = copyUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'VALIDATION_ERROR', error: 'Invalid input', details: parsed.error.flatten().fieldErrors });
    }

    try {
      const result = await booksService.updateCopy({
        tenantId: req.tenantId,
        userId: req.user.userId,
        copyId: req.params.copyId,
        data: parsed.data,
        ipAddress: req.ip
      });

      if (result.error === 'NOT_FOUND') return res.status(404).json({ error: 'Copy not found' });
      if (result.error === 'CANNOT_MANUALLY_AVAIL_ISSUED') {
        return res.status(409).json({ error: 'An issued book copy cannot be manually marked Available. Process a book return in Circulation module first.' });
      }

      res.json(result.data);
    } catch (err) {
      if (err.code === '22P02') return res.status(404).json({ error: 'Copy not found' });
      console.error('Update copy error:', err);
      res.status(500).json({ error: 'Internal server error while updating copy' });
    }
  }

  async replaceBarcode(req, res) {
    const { newBarcode } = req.body;
    if (!newBarcode || typeof newBarcode !== 'string' || !newBarcode.trim()) {
      return res.status(400).json({ error: 'newBarcode string is required' });
    }

    try {
      const result = await booksService.replaceBarcode({
        tenantId: req.tenantId,
        userId: req.user.userId,
        copyId: req.params.copyId,
        newBarcode: newBarcode.trim(),
        ipAddress: req.ip
      });

      if (result.error === 'DUPLICATE_BARCODE') {
        return res.status(409).json({ error: `Barcode ${result.barcode} is already assigned to another book copy.` });
      }
      if (result.error === 'NOT_FOUND') return res.status(404).json({ error: 'Copy not found' });

      res.json(result.data);
    } catch (err) {
      if (err.code === '22P02') return res.status(404).json({ error: 'Copy not found' });
      console.error('Replace barcode error:', err);
      res.status(500).json({ error: 'Internal server error while replacing barcode' });
    }
  }

  async printBarcodes(req, res) {
    const { copyIds } = req.body;
    if (!Array.isArray(copyIds) || copyIds.length === 0) {
      return res.status(400).json({ error: 'copyIds must be a non-empty array' });
    }

    try {
      const data = await booksService.getBarcodePrintData(req.tenantId, copyIds);
      res.json(data);
    } catch (err) {
      console.error('Print barcode data error:', err);
      res.status(500).json({ error: 'Internal server error fetching barcode print labels' });
    }
  }

  async exportCsv(req, res) {
    const branchId = req.branchId || req.query.branchId || null;
    try {
      const csvStr = await booksService.exportCatalogCsv(req.tenantId, branchId);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=book_catalog_${Date.now()}.csv`);
      res.status(200).send(csvStr);
    } catch (err) {
      console.error('Export books CSV error:', err);
      res.status(500).json({ error: 'Internal server error exporting book catalog CSV' });
    }
  }

  async getBooks(req, res) {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 200);
    const search = (req.query.search || req.query.q || '').trim();
    const category = (req.query.category || '').trim();
    const rawBranch = req.query.branchId || req.branchId || '';
    const branchId = (rawBranch && rawBranch !== 'all' && rawBranch !== 'undefined') ? rawBranch.trim() : '';

    try {
      const catalog = await booksService.getBooksCatalog(req.tenantId, {
        search,
        category,
        branchId,
        page,
        limit
      });

      if (req.query.paginate === 'true') {
        return res.json({
          data: catalog.rows,
          pagination: { page, limit, total: catalog.total, totalPages: catalog.totalPages }
        });
      }

      res.json(catalog.rows);
    } catch (err) {
      console.error('List books error:', err);
      res.status(500).json({ error: 'Internal server error while listing books' });
    }
  }

  async getBookById(req, res) {
    try {
      const rawBranch = req.branchId || req.query.branchId || null;
      const branchId = (rawBranch && rawBranch !== 'all' && rawBranch !== 'undefined') ? rawBranch : null;
      const book = await booksService.getBookDetail(req.tenantId, req.params.id, branchId);
      if (!book) return res.status(404).json({ error: 'Book not found' });
      res.json(book);
    } catch (err) {
      if (err.code === '22P02') return res.status(404).json({ error: 'Book not found' });
      console.error('Get book error:', err);
      res.status(500).json({ error: 'Internal server error while fetching book' });
    }
  }

  async createBook(req, res) {
    const parsed = bookCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'VALIDATION_ERROR', error: 'Invalid input', details: parsed.error.flatten().fieldErrors });
    }

    try {
      const bookData = { ...parsed.data };
      if (!bookData.branchId && req.branchId) {
        bookData.branchId = req.branchId;
      }

      const result = await booksService.createBook({
        tenantId: req.tenantId,
        userId: req.user.userId,
        data: bookData,
        ipAddress: req.ip
      });

      if (result.error === 'DUPLICATE_ISBN') {
        return res.status(409).json({ code: 'DUPLICATE_ISBN', error: 'A book with this ISBN already exists in this catalog' });
      }
      if (result.error === 'TENANT_NOT_FOUND') return res.status(404).json({ error: 'Tenant not found' });
      if (result.error === 'NO_BRANCH') {
        return res.status(400).json({ error: 'No branch exists for this tenant yet — create a branch before adding books' });
      }

      res.status(201).json(result.data);
    } catch (err) {
      console.error('Create book error:', err);
      res.status(500).json({ error: 'Internal server error while creating book' });
    }
  }

  async updateBook(req, res) {
    const parsed = bookUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'VALIDATION_ERROR', error: 'Invalid input', details: parsed.error.flatten().fieldErrors });
    }

    try {
      const result = await booksService.updateBook({
        tenantId: req.tenantId,
        userId: req.user.userId,
        bookId: req.params.id,
        data: parsed.data,
        ipAddress: req.ip
      });

      if (result.error === 'NOT_FOUND') return res.status(404).json({ error: 'Book not found' });
      res.json(result.data);
    } catch (err) {
      if (err.code === '22P02') return res.status(404).json({ error: 'Book not found' });
      console.error('Update book error:', err);
      res.status(500).json({ error: 'Internal server error while updating book' });
    }
  }

  async addCopies(req, res) {
    const parsed = copyAddSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ code: 'VALIDATION_ERROR', error: 'Invalid input', details: parsed.error.flatten().fieldErrors });
    }

    try {
      const copyData = { ...parsed.data };
      if (!copyData.branchId && req.branchId) {
        copyData.branchId = req.branchId;
      }

      const result = await booksService.addCopies({
        tenantId: req.tenantId,
        userId: req.user.userId,
        bookId: req.params.id,
        data: copyData,
        ipAddress: req.ip
      });

      if (result.error === 'NOT_FOUND') return res.status(404).json({ error: 'Book not found' });
      if (result.error === 'DUPLICATE_BARCODE') {
        return res.status(409).json({ error: 'One of the provided barcodes already exists for this tenant.' });
      }

      res.status(201).json(result.data);
    } catch (err) {
      console.error('Add copy error:', err);
      res.status(500).json({ error: 'Internal server error while adding physical copy' });
    }
  }

  async deleteBook(req, res) {
    try {
      const result = await booksService.archiveBook({
        tenantId: req.tenantId,
        userId: req.user.userId,
        bookId: req.params.id,
        ipAddress: req.ip
      });

      if (result.error === 'ISSUED_COPIES_EXIST') {
        return res.status(409).json({ error: 'Cannot archive a book with copies currently issued. Wait for all copies to be returned first.' });
      }
      if (result.error === 'NOT_FOUND') return res.status(404).json({ error: 'Book not found' });

      res.json(result.data);
    } catch (err) {
      if (err.code === '22P02') return res.status(404).json({ error: 'Book not found' });
      console.error('Archive book error:', err);
      res.status(500).json({ error: 'Internal server error while archiving book' });
    }
  }

  async bulkImport(req, res) {
    const { rows } = req.body;
    try {
      const result = await booksService.bulkImportBooks({
        tenantId: req.tenantId,
        userId: req.user.userId,
        rows,
        ipAddress: req.ip
      });

      if (result.error === 'EMPTY_ROWS') return res.status(400).json({ error: 'rows must be a non-empty array' });
      if (result.error === 'EXCEEDS_LIMIT') return res.status(400).json({ error: 'Maximum 1000 rows per import' });
      if (result.error === 'TENANT_NOT_FOUND') return res.status(404).json({ error: 'Tenant not found' });
      if (result.error === 'NO_BRANCH') {
        return res.status(400).json({ error: 'No branch exists for this tenant yet — create a branch before importing books' });
      }

      res.status(result.created.length > 0 ? 201 : 400).json(result);
    } catch (err) {
      console.error('Bulk import error:', err);
      res.status(500).json({ error: 'Failed executing bulk import' });
    }
  }

  async addCopies(req, res) {
    try {
      const result = await booksService.addCopies({
        tenantId: req.tenantId,
        userId: req.user.userId,
        bookId: req.params.id,
        data: req.body,
        ipAddress: req.ip
      });

      if (result.error === 'NOT_FOUND') return res.status(404).json({ error: 'Book not found' });
      if (result.error === 'BARCODE_DUPLICATE') {
        return res.status(409).json({ error: 'One of the provided barcodes already exists for this tenant.' });
      }

      res.status(201).json(result.data);
    } catch (err) {
      if (err.code === '22P02') return res.status(404).json({ error: 'Book not found' });
      console.error('Add copy error:', err);
      res.status(500).json({ error: 'Internal server error while adding physical copy' });
    }
  }
}

module.exports = new BooksController();
