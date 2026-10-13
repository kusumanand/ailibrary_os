const pool = require('../../db/pool');
const booksRepository = require('./books.repository');
const { logAction } = require('../../utils/audit');
const { parseRackString } = require('./books.helpers');

/**
 * Books Service
 * Single Responsibility: Business rules, transactions, copy creation, bulk importing, and audit logging.
 */
class BooksService {
  async getDashboardMetrics(tenantId, branchId = null) {
    return booksRepository.getDashboardMetrics(tenantId, branchId);
  }

  async lookupBarcode(tenantId, barcode) {
    return booksRepository.lookupBarcode(tenantId, barcode);
  }

  async updateCopy({ tenantId, userId, copyId, data, ipAddress }) {
    const { branchId, rack, condition, status } = data;
    const currentCopy = await booksRepository.findCopyById(tenantId, copyId);
    if (!currentCopy) return { error: 'NOT_FOUND' };

    if (currentCopy.status === 'issued' && status === 'available') {
      return { error: 'CANNOT_MANUALLY_AVAIL_ISSUED' };
    }

    let rackLocationId = null;
    if (rack) {
      const { floor, rack_number, shelf_number } = parseRackString(rack);
      const rackRes = await pool.query(
        `INSERT INTO rack_locations (tenant_id, branch_id, floor, rack_number, shelf_number)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [tenantId, branchId || currentCopy.branch_id, floor, rack_number, shelf_number]
      );
      rackLocationId = rackRes.rows[0].id;
    }

    const updated = await booksRepository.updateCopyRecord(tenantId, copyId, {
      branchId,
      rackLocationId,
      condition,
      status
    });

    await logAction({
      tenantId,
      userId,
      action: 'BOOK_COPY_UPDATE',
      resourceType: 'book_copies',
      resourceId: copyId,
      details: { condition, status },
      ipAddress
    });

    return { data: updated };
  }

  async replaceBarcode({ tenantId, userId, copyId, newBarcode, ipAddress }) {
    const cleanBarcode = newBarcode.trim();
    const isDup = await booksRepository.checkDuplicateBarcode(tenantId, cleanBarcode, copyId);
    if (isDup) return { error: 'DUPLICATE_BARCODE', barcode: cleanBarcode };

    const updated = await booksRepository.updateBarcode(tenantId, copyId, cleanBarcode);
    if (!updated) return { error: 'NOT_FOUND' };

    await logAction({
      tenantId,
      userId,
      action: 'BARCODE_REPLACE',
      resourceType: 'book_copies',
      resourceId: copyId,
      details: { newBarcode: cleanBarcode },
      ipAddress
    });

    return { data: updated };
  }

  async getBarcodePrintData(tenantId, copyIds) {
    return booksRepository.getBarcodePrintData(tenantId, copyIds);
  }

  async exportCatalogCsv(tenantId, branchId = null) {
    const rows = await booksRepository.getExportCatalogRows(tenantId, branchId);
    const headers = ['ISBN', 'Title', 'Author', 'Publisher', 'Publish Year', 'Category', 'Barcode', 'Condition', 'Status', 'Branch'];
    const formattedRows = rows.map(r => [
      `"${r.isbn}"`, `"${(r.title || '').replace(/"/g, '""')}"`, `"${(r.author || '').replace(/"/g, '""')}"`,
      `"${(r.publisher || '').replace(/"/g, '""')}"`, r.publishYear || '', `"${r.category || ''}"`,
      `"${r.barcode}"`, r.condition, r.status, `"${r.branchName}"`
    ]);

    return [headers.join(','), ...formattedRows.map(r => r.join(','))].join('\n');
  }

  async getBooksCatalog(tenantId, options) {
    return booksRepository.getBooksCatalog(tenantId, options);
  }

  async getBookDetail(tenantId, bookId, branchId = null) {
    return booksRepository.findBookDetail(tenantId, bookId, branchId);
  }

  async createBook({ tenantId, userId, data, ipAddress }) {
    const {
      isbn, title, subtitle, author, publisher, publishYear, edition, language,
      category, subject, description, pages, price, branchId: reqBranchId, shelfId, rack, count
    } = data;

    const exists = await booksRepository.checkExistingIsbn(tenantId, isbn);
    if (exists) {
      return { error: 'DUPLICATE_ISBN' };
    }

    const tenantResult = await pool.query('SELECT subscription_tier, subdomain FROM tenants WHERE id = $1', [tenantId]);
    if (tenantResult.rows.length === 0) return { error: 'TENANT_NOT_FOUND' };
    const { subscription_tier: tier, subdomain } = tenantResult.rows[0];
    const isPremium = tier === 'premium';

    let targetShelfId = shelfId || null;
    let branchId = reqBranchId || null;

    if (targetShelfId) {
      const shelfRes = await pool.query('SELECT id, branch_id FROM shelves WHERE id = $1 AND tenant_id = $2', [targetShelfId, tenantId]);
      if (shelfRes.rows.length > 0) {
        branchId = shelfRes.rows[0].branch_id;
      }
    }

    if (!branchId) {
      const branchRes = await pool.query('SELECT id FROM branches WHERE tenant_id = $1 ORDER BY created_at ASC LIMIT 1', [tenantId]);
      if (branchRes.rows.length === 0) {
        return { error: 'NO_BRANCH' };
      }
      branchId = branchRes.rows[0].id;
    }

    let rackLocationId = null;
    if (rack) {
      const { floor, rack_number, shelf_number } = parseRackString(rack);
      const rackRes = await pool.query(
        `INSERT INTO rack_locations (tenant_id, branch_id, floor, rack_number, shelf_number)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [tenantId, branchId, floor, rack_number, shelf_number]
      );
      rackLocationId = rackRes.rows[0].id;
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const bookRes = await client.query(
        `INSERT INTO books (
           tenant_id, isbn, title, subtitle, author, publisher, publish_year,
           edition, language, category, subject, description, pages, price, is_digital
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, false)
         RETURNING *`,
        [
          tenantId, isbn, title, subtitle || null, author, publisher || null,
          publishYear || null, edition || null, language || 'English',
          category || null, subject || null, description || null, pages || null, price || null
        ]
      );
      const book = bookRes.rows[0];

      const copyCount = Math.max(count || 1, 1);
      const createdCopies = [];

      for (let i = 1; i <= copyCount; i++) {
        const barcode = `BAR-${subdomain.toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}`;
        const rfidTag = isPremium ? `RFID-${Math.floor(100000 + Math.random() * 900000)}` : null;

        const copyRes = await client.query(
          `INSERT INTO book_copies (
             tenant_id, book_id, branch_id, rack_location_id, shelf_id,
             barcode, rfid_tag_id, copy_number, condition, status
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'new', 'available')
           RETURNING id, barcode, copy_number AS "copyNumber", condition, status`,
          [tenantId, book.id, branchId, rackLocationId, targetShelfId, barcode, rfidTag, i]
        );
        createdCopies.push(copyRes.rows[0]);
      }

      await client.query('COMMIT');

      await logAction({
        tenantId,
        userId,
        action: 'BOOK_CREATE',
        resourceType: 'books',
        resourceId: book.id,
        details: { isbn, title, copiesCreated: copyCount },
        ipAddress
      });

      return {
        data: {
          ...book,
          totalCopies: copyCount,
          availableCopies: copyCount,
          copies: createdCopies
        }
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async updateBook({ tenantId, userId, bookId, data, ipAddress }) {
    const d = data;
    const result = await pool.query(
      `UPDATE books
       SET title        = COALESCE($1, title),
           subtitle     = COALESCE($2, subtitle),
           author       = COALESCE($3, author),
           publisher    = COALESCE($4, publisher),
           publish_year = COALESCE($5, publish_year),
           edition      = COALESCE($6, edition),
           language     = COALESCE($7, language),
           category     = COALESCE($8, category),
           subject      = COALESCE($9, subject),
           description  = COALESCE($10, description),
           pages        = COALESCE($11, pages),
           price        = COALESCE($12, price)
       WHERE id = $13 AND tenant_id = $14 AND is_active = true
       RETURNING *`,
      [
        d.title || null, d.subtitle || null, d.author || null, d.publisher || null,
        d.publishYear || null, d.edition || null, d.language || null, d.category || null,
        d.subject || null, d.description || null, d.pages || null, d.price || null,
        bookId, tenantId
      ]
    );

    if (result.rows.length === 0) return { error: 'NOT_FOUND' };

    await logAction({
      tenantId,
      userId,
      action: 'BOOK_UPDATE',
      resourceType: 'books',
      resourceId: bookId,
      details: d,
      ipAddress
    });

    return { data: result.rows[0] };
  }

  async addCopies({ tenantId, userId, bookId, data, ipAddress }) {
    const { branchId: reqBranchId, shelfId, rack, condition, count, customBarcodes } = data;

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const bookRes = await client.query('SELECT id, title FROM books WHERE id = $1 AND tenant_id = $2 AND is_active = true', [bookId, tenantId]);
      if (bookRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return { error: 'NOT_FOUND' };
      }

      const tenantRes = await client.query('SELECT subdomain FROM tenants WHERE id = $1', [tenantId]);
      const subdomain = tenantRes.rows[0].subdomain;

      let targetShelfId = shelfId || null;
      let branchId = reqBranchId || null;

      if (targetShelfId) {
        const sRes = await client.query('SELECT id, branch_id FROM shelves WHERE id = $1 AND tenant_id = $2', [targetShelfId, tenantId]);
        if (sRes.rows.length > 0) branchId = sRes.rows[0].branch_id;
      }

      if (!branchId) {
        const bRes = await client.query('SELECT id FROM branches WHERE tenant_id = $1 ORDER BY created_at ASC LIMIT 1', [tenantId]);
        branchId = bRes.rows[0]?.id;
      }

      let rackLocationId = null;
      if (rack) {
        const { floor, rack_number, shelf_number } = parseRackString(rack);
        const rackRes = await client.query(
          `INSERT INTO rack_locations (tenant_id, branch_id, floor, rack_number, shelf_number)
           VALUES ($1, $2, $3, $4, $5) RETURNING id`,
          [tenantId, branchId, floor, rack_number, shelf_number]
        );
        rackLocationId = rackRes.rows[0].id;
      }

      const maxCopyRes = await client.query('SELECT COALESCE(MAX(copy_number), 0) AS max_num FROM book_copies WHERE book_id = $1 AND tenant_id = $2', [bookId, tenantId]);
      let currentCopyNum = parseInt(maxCopyRes.rows[0].max_num, 10);

      const addedCopies = [];
      const copyCount = Math.max(count || 1, 1);

      for (let i = 0; i < copyCount; i++) {
        currentCopyNum++;
        const barcode = (customBarcodes && customBarcodes[i])
          ? customBarcodes[i].trim()
          : `BAR-${subdomain.toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}`;

        const copyRes = await client.query(
          `INSERT INTO book_copies (tenant_id, book_id, branch_id, rack_location_id, shelf_id, barcode, copy_number, condition, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'available')
           RETURNING id, barcode, copy_number AS "copyNumber", condition, status`,
          [tenantId, bookId, branchId, rackLocationId, targetShelfId, barcode, currentCopyNum, condition]
        );
        addedCopies.push(copyRes.rows[0]);
      }

      await client.query('COMMIT');

      await logAction({
        tenantId,
        userId,
        action: 'BOOK_COPY_ADD',
        resourceType: 'books',
        resourceId: bookId,
        details: { addedCount: addedCopies.length },
        ipAddress
      });

      return { data: { bookId, addedCopies } };
    } catch (err) {
      await client.query('ROLLBACK');
      if (err.code === '23505') {
        return { error: 'DUPLICATE_BARCODE' };
      }
      throw err;
    } finally {
      client.release();
    }
  }

  async archiveBook({ tenantId, userId, bookId, ipAddress }) {
    const hasIssued = await booksRepository.checkIssuedCopies(tenantId, bookId);
    if (hasIssued) return { error: 'ISSUED_COPIES_EXIST' };

    const archived = await booksRepository.archiveBook(tenantId, bookId);
    if (!archived) return { error: 'NOT_FOUND' };

    await logAction({
      tenantId,
      userId,
      action: 'BOOK_ARCHIVE',
      resourceType: 'books',
      resourceId: bookId,
      details: {},
      ipAddress
    });

    return { data: { id: bookId, archived: true } };
  }

  async bulkImportBooks({ tenantId, userId, rows, ipAddress }) {
    if (!Array.isArray(rows) || rows.length === 0) return { error: 'EMPTY_ROWS' };
    if (rows.length > 1000) return { error: 'EXCEEDS_LIMIT' };

    const tenantResult = await pool.query('SELECT subscription_tier, subdomain FROM tenants WHERE id = $1', [tenantId]);
    if (tenantResult.rows.length === 0) return { error: 'TENANT_NOT_FOUND' };
    const { subscription_tier: tier, subdomain } = tenantResult.rows[0];
    const isPremium = tier === 'premium';

    const branchResult = await pool.query('SELECT id FROM branches WHERE tenant_id = $1 ORDER BY created_at ASC LIMIT 1', [tenantId]);
    if (branchResult.rows.length === 0) return { error: 'NO_BRANCH' };
    const branchId = branchResult.rows[0].id;

    const { bookImportRowSchema } = require('./books.validators');
    const created = [];
    const failed = [];

    for (const [index, row] of rows.entries()) {
      const parsed = bookImportRowSchema.safeParse(row);
      if (!parsed.success) {
        failed.push({ index, reason: 'Invalid input', details: parsed.error.flatten().fieldErrors });
        continue;
      }

      const { isbn, title, author, publisher, publishYear, category, rack, copies } = parsed.data;

      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        const bookResult = await client.query(
          `INSERT INTO books (tenant_id, isbn, title, author, publisher, publish_year, category, is_digital)
           VALUES ($1, $2, $3, $4, $5, $6, $7, false) RETURNING id`,
          [tenantId, isbn, title, author, publisher || null, publishYear || null, category || null]
        );
        const bookId = bookResult.rows[0].id;

        const { floor, rack_number, shelf_number } = parseRackString(rack);
        const rackResult = await client.query(
          `INSERT INTO rack_locations (tenant_id, branch_id, floor, rack_number, shelf_number)
           VALUES ($1, $2, $3, $4, $5) RETURNING id`,
          [tenantId, branchId, floor, rack_number, shelf_number]
        );

        const copyCount = Math.max(copies || 1, 1);
        for (let c = 1; c <= copyCount; c++) {
          const barcode = `BAR-${subdomain.toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}`;
          const rfidTag = isPremium ? `RFID-${Math.floor(100000 + Math.random() * 900000)}` : null;

          await client.query(
            `INSERT INTO book_copies (tenant_id, book_id, branch_id, rack_location_id, barcode, rfid_tag_id, copy_number, condition, status)
             VALUES ($1, $2, $3, $4, $5, $6, $7, 'new', 'available')`,
            [tenantId, bookId, branchId, rackResult.rows[0].id, barcode, rfidTag, c]
          );
        }

        await client.query('COMMIT');
        created.push({ index, id: bookId, title, copies: copyCount });
      } catch (err) {
        await client.query('ROLLBACK');
        failed.push({ index, reason: err.code === '23505' ? 'Duplicate barcode / ISBN' : 'Insert failed' });
      } finally {
        client.release();
      }
    }

    await logAction({
      tenantId,
      userId,
      action: 'BOOK_BULK_IMPORT',
      resourceType: 'books',
      details: { createdCount: created.length, failedCount: failed.length },
      ipAddress
    });

    return { created, failed };
  }

  async addCopies({ tenantId, userId, bookId, data, ipAddress }) {
    const book = await booksRepository.findBookDetail(tenantId, bookId);
    if (!book) return { error: 'NOT_FOUND' };

    let { branchId, shelfId, rack, condition, count, customBarcodes, barcode } = data;
    if (barcode && (!customBarcodes || customBarcodes.length === 0)) {
      customBarcodes = [barcode];
      count = 1;
    }

    const tenantRes = await pool.query('SELECT subdomain FROM tenants WHERE id = $1', [tenantId]);
    const subdomain = tenantRes.rows[0]?.subdomain || 'LIB';

    let targetShelfId = shelfId || null;
    if (targetShelfId) {
      const sRes = await pool.query('SELECT id, branch_id FROM shelves WHERE id = $1 AND tenant_id = $2', [targetShelfId, tenantId]);
      if (sRes.rows.length > 0) {
        branchId = sRes.rows[0].branch_id;
      }
    }

    if (!branchId) {
      const bRes = await pool.query('SELECT id FROM branches WHERE tenant_id = $1 ORDER BY created_at ASC LIMIT 1', [tenantId]);
      branchId = bRes.rows[0]?.id;
    }

    let rackLocationId = null;
    if (rack) {
      const { floor, rack_number, shelf_number } = parseRackString(rack);
      const rackRes = await pool.query(
        `INSERT INTO rack_locations (tenant_id, branch_id, floor, rack_number, shelf_number)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [tenantId, branchId, floor, rack_number, shelf_number]
      );
      rackLocationId = rackRes.rows[0].id;
    }

    const maxCopyRes = await pool.query('SELECT COALESCE(MAX(copy_number), 0) AS max_num FROM book_copies WHERE book_id = $1 AND tenant_id = $2', [bookId, tenantId]);
    let currentCopyNum = parseInt(maxCopyRes.rows[0].max_num, 10);

    const copyCount = Math.max(count || 1, 1);
    const addedCopies = [];

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (let i = 0; i < copyCount; i++) {
        currentCopyNum++;
        const bc = (customBarcodes && customBarcodes[i])
          ? customBarcodes[i].trim()
          : `BAR-${subdomain.toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}`;

        const copyRes = await client.query(
          `INSERT INTO book_copies (tenant_id, book_id, branch_id, rack_location_id, shelf_id, barcode, copy_number, condition, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'available')
           RETURNING id, barcode, copy_number AS "copyNumber", condition, status`,
          [tenantId, bookId, branchId, rackLocationId, targetShelfId, bc, currentCopyNum, condition || 'good']
        );
        addedCopies.push(copyRes.rows[0]);
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      if (err.code === '23505') {
        return { error: 'BARCODE_DUPLICATE' };
      }
      throw err;
    } finally {
      client.release();
    }

    await logAction({
      tenantId,
      userId,
      action: 'BOOK_COPY_ADD',
      resourceType: 'books',
      resourceId: bookId,
      details: { addedCount: addedCopies.length },
      ipAddress
    });

    return {
      data: {
        id: addedCopies[0]?.id,
        bookId,
        addedCopies
      }
    };
  }
}

module.exports = new BooksService();
