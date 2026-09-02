const express = require('express');
const pool = require('../db/pool');
const { authenticate, requireTenant, requirePermission, requireFeature } = require('../middleware/rbac');
const { logAction } = require('../utils/audit');
const {
  bookCreateSchema,
  bookUpdateSchema,
  copyAddSchema,
  copyUpdateSchema,
  bookImportRowSchema
} = require('../modules/books/books.validators');
const { parseRackString, formatCatalogExportCsv } = require('../modules/books/books.helpers');

const router = express.Router();

router.use(authenticate, requireTenant);

// GET /api/books/export/csv — Export Catalog Dataset to CSV
router.get('/export/csv', requirePermission('BOOK_VIEW'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT b.isbn, b.title, b.author, b.publisher, b.publish_year, b.category, b.edition, b.language, b.price,
              (SELECT COUNT(*) FROM book_copies bc WHERE bc.book_id = b.id AND bc.tenant_id = $1) AS total_copies,
              (SELECT COUNT(*) FROM book_copies bc WHERE bc.book_id = b.id AND bc.tenant_id = $1 AND bc.status = 'available') AS available_copies
       FROM books b
       WHERE b.tenant_id = $1 AND b.is_active = true
       ORDER BY b.title ASC`,
      [req.tenantId]
    );

    const csvContent = formatCatalogExportCsv(result.rows);

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'BOOK_EXPORT_CSV',
      resourceType: 'books',
      details: { count: result.rows.length },
      ipAddress: req.ip
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="book_catalog_export.csv"');
    res.send(csvContent);
  } catch (err) {
    console.error('Export book catalog CSV error:', err);
    res.status(500).json({ error: 'Failed exporting book catalog CSV' });
  }
});

// GET /api/books/dashboard — Real-time Catalog Metrics for Dashboard Cards
router.get('/dashboard', requirePermission('BOOK_VIEW'), async (req, res) => {
  try {
    const tenantId = req.tenantId;

    const statsRes = await pool.query(
      `SELECT
         (SELECT COUNT(*) FROM books WHERE tenant_id = $1 AND is_active = true) AS "totalBooks",
         (SELECT COUNT(*) FROM book_copies WHERE tenant_id = $1) AS "totalCopies",
         (SELECT COUNT(*) FROM book_copies WHERE tenant_id = $1 AND status = 'available') AS "availableCopies",
         (SELECT COUNT(*) FROM book_copies WHERE tenant_id = $1 AND status = 'issued') AS "issuedCopies",
         (SELECT COUNT(*) FROM book_copies WHERE tenant_id = $1 AND status = 'reserved') AS "reservedCopies",
         (SELECT COUNT(*) FROM circulation_records WHERE tenant_id = $1 AND status IN ('issued', 'overdue') AND due_date < CURRENT_DATE) AS "overdueCopies",
         (SELECT COUNT(*) FROM book_copies WHERE tenant_id = $1 AND (status = 'lost' OR condition = 'lost')) AS "lostCopies",
         (SELECT COUNT(*) FROM book_copies WHERE tenant_id = $1 AND (status = 'damaged' OR condition = 'damaged')) AS "damagedCopies",
         (SELECT COUNT(DISTINCT category) FROM books WHERE tenant_id = $1 AND category IS NOT NULL AND is_active = true) AS "totalCategories",
         (SELECT COUNT(DISTINCT author) FROM books WHERE tenant_id = $1 AND author IS NOT NULL AND is_active = true) AS "totalAuthors",
         (SELECT COUNT(DISTINCT publisher) FROM books WHERE tenant_id = $1 AND publisher IS NOT NULL AND is_active = true) AS "totalPublishers"`,
      [tenantId]
    );

    const row = statsRes.rows[0] || {};
    const metrics = {
      totalBooks: parseInt(row.totalBooks, 10) || 0,
      totalCopies: parseInt(row.totalCopies, 10) || 0,
      availableCopies: parseInt(row.availableCopies, 10) || 0,
      issuedCopies: parseInt(row.issuedCopies, 10) || 0,
      reservedCopies: parseInt(row.reservedCopies, 10) || 0,
      overdueCopies: parseInt(row.overdueCopies, 10) || 0,
      lostCopies: parseInt(row.lostCopies, 10) || 0,
      damagedCopies: parseInt(row.damagedCopies, 10) || 0,
      totalCategories: parseInt(row.totalCategories, 10) || 0,
      totalAuthors: parseInt(row.totalAuthors, 10) || 0,
      totalPublishers: parseInt(row.totalPublishers, 10) || 0
    };

    res.json(metrics);
  } catch (err) {
    console.error('Book catalog dashboard error:', err);
    res.status(500).json({ error: 'Internal server error fetching book catalog metrics' });
  }
});

// GET /api/books/copies/lookup/:barcode — Barcode Scanner Lookup Integration
router.get('/copies/lookup/:barcode', requirePermission('BOOK_VIEW'), async (req, res) => {
  const barcode = req.params.barcode;
  try {
    const result = await pool.query(
      `SELECT bc.id AS "copyId", bc.barcode, bc.rfid_tag_id AS "rfidTag", bc.condition, bc.status,
              b.id AS "bookId", b.isbn, b.title AS "bookTitle", b.author AS "bookAuthor", b.category,
              br.name AS "branchName", br.code AS "branchCode",
              s.id AS "shelfId", s.name AS "shelfName", s.code AS "shelfCode",
              CASE
                WHEN s.id IS NOT NULL THEN br.name || ' → ' || s.floor || ' → ' || s.section || ' → Rack ' || s.rack_number || ' → Shelf ' || s.name || ' (' || s.code || ')'
                WHEN rl.id IS NOT NULL THEN rl.floor || ' / Rack ' || rl.rack_number || ' / Shelf ' || rl.shelf_number
                ELSE 'Unassigned'
              END AS "rack"
       FROM book_copies bc
       JOIN books b ON b.id = bc.book_id
       JOIN branches br ON br.id = bc.branch_id
       LEFT JOIN shelves s ON s.id = bc.shelf_id
       LEFT JOIN rack_locations rl ON rl.id = bc.rack_location_id
       WHERE bc.tenant_id = $1 AND (bc.barcode = $2 OR bc.rfid_tag_id = $2)`,
      [req.tenantId, barcode]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ code: 'BARCODE_NOT_FOUND', error: 'Barcode not found in your library catalog' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Barcode lookup error:', err);
    res.status(500).json({ error: 'Internal server error executing barcode lookup' });
  }
});

// PUT /api/books/copies/:copyId — Update Physical Copy Status/Condition/Location
router.put('/copies/:copyId', requirePermission('BOOK_UPDATE'), async (req, res) => {
  const parsed = copyUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ code: 'VALIDATION_ERROR', error: 'Invalid input', details: parsed.error.flatten().fieldErrors });
  }

  const { branchId, rack, condition, status } = parsed.data;

  try {
    const copyCheck = await pool.query(
      `SELECT bc.id, bc.status, bc.branch_id FROM book_copies bc WHERE bc.id = $1 AND bc.tenant_id = $2`,
      [req.params.copyId, req.tenantId]
    );
    if (copyCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Copy not found' });
    }

    const currentCopy = copyCheck.rows[0];
    if (currentCopy.status === 'issued' && status === 'available') {
      return res.status(409).json({ error: 'An issued book copy cannot be manually marked Available. Process a book return in Circulation module first.' });
    }

    let rackLocationId = null;
    if (rack) {
      const { floor, rack_number, shelf_number } = parseRackString(rack);
      const rackRes = await pool.query(
        `INSERT INTO rack_locations (tenant_id, branch_id, floor, rack_number, shelf_number)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [req.tenantId, branchId || currentCopy.branch_id, floor, rack_number, shelf_number]
      );
      rackLocationId = rackRes.rows[0].id;
    }

    const result = await pool.query(
      `UPDATE book_copies
       SET branch_id = COALESCE($1, branch_id),
           rack_location_id = COALESCE($2, rack_location_id),
           condition = COALESCE($3, condition),
           status = COALESCE($4, status)
       WHERE id = $5 AND tenant_id = $6
       RETURNING id, barcode, condition, status, branch_id AS "branchId"`,
      [branchId || null, rackLocationId || null, condition || null, status || null, req.params.copyId, req.tenantId]
    );

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'BOOK_COPY_UPDATE',
      resourceType: 'book_copies',
      resourceId: req.params.copyId,
      details: { condition, status },
      ipAddress: req.ip
    });

    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '22P02') return res.status(404).json({ error: 'Copy not found' });
    console.error('Update copy error:', err);
    res.status(500).json({ error: 'Internal server error while updating copy' });
  }
});

// PUT /api/books/copies/:copyId/replace-barcode — Replace Lost/Damaged Barcode
router.put('/copies/:copyId/replace-barcode', requirePermission('BOOK_UPDATE'), async (req, res) => {
  const { newBarcode } = req.body;
  if (!newBarcode || typeof newBarcode !== 'string' || !newBarcode.trim()) {
    return res.status(400).json({ error: 'newBarcode string is required' });
  }

  const cleanBarcode = newBarcode.trim();
  try {
    const dupCheck = await pool.query('SELECT id FROM book_copies WHERE tenant_id = $1 AND barcode = $2 AND id != $3', [req.tenantId, cleanBarcode, req.params.copyId]);
    if (dupCheck.rows.length > 0) {
      return res.status(409).json({ error: `Barcode ${cleanBarcode} is already assigned to another book copy.` });
    }

    const result = await pool.query(
      `UPDATE book_copies SET barcode = $1 WHERE id = $2 AND tenant_id = $3 RETURNING id, barcode, condition, status`,
      [cleanBarcode, req.params.copyId, req.tenantId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Copy not found' });
    }

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'BARCODE_REPLACE',
      resourceType: 'book_copies',
      resourceId: req.params.copyId,
      details: { newBarcode: cleanBarcode },
      ipAddress: req.ip
    });

    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '22P02') return res.status(404).json({ error: 'Copy not found' });
    console.error('Replace barcode error:', err);
    res.status(500).json({ error: 'Internal server error while replacing barcode' });
  }
});

// POST /api/books/barcodes/print-data — Label Print Sticker Dataset
router.post('/barcodes/print-data', requirePermission('BOOK_BARCODE_SCAN'), async (req, res) => {
  const { copyIds } = req.body;
  if (!Array.isArray(copyIds) || copyIds.length === 0) {
    return res.status(400).json({ error: 'copyIds must be a non-empty array' });
  }

  try {
    const tenantRes = await pool.query('SELECT name FROM tenants WHERE id = $1', [req.tenantId]);
    const libraryName = tenantRes.rows[0]?.name || 'Library System';

    const copiesRes = await pool.query(
      `SELECT bc.id AS "copyId", bc.barcode, bc.copy_number AS "copyNumber",
              b.title AS "bookTitle", b.author AS "bookAuthor", b.isbn,
              br.name AS "branchName"
       FROM book_copies bc
       JOIN books b ON b.id = bc.book_id
       JOIN branches br ON br.id = bc.branch_id
       WHERE bc.tenant_id = $1 AND bc.id = ANY($2::uuid[])`,
      [req.tenantId, copyIds]
    );

    const labels = copiesRes.rows.map(c => ({
      libraryName,
      bookTitle: c.bookTitle,
      author: c.bookAuthor,
      barcode: c.barcode,
      copyNumber: `Copy #${c.copyNumber || 1}`,
      isbn: c.isbn,
      branchName: c.branchName
    }));

    res.json({ libraryName, labels });
  } catch (err) {
    console.error('Print barcode data error:', err);
    res.status(500).json({ error: 'Internal server error fetching barcode print labels' });
  }
});

// GET /api/books/export/csv — Export Catalog CSV
router.get('/export/csv', requirePermission('BOOK_VIEW'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT b.isbn, b.title, b.author, b.publisher, b.publish_year AS "publishYear", b.category,
              bc.barcode, bc.condition, bc.status, br.name AS "branchName"
       FROM books b
       JOIN book_copies bc ON bc.book_id = b.id
       JOIN branches br ON br.id = bc.branch_id
       WHERE b.tenant_id = $1 AND b.is_active = true
       ORDER BY b.title ASC`,
      [req.tenantId]
    );

    const headers = ['ISBN', 'Title', 'Author', 'Publisher', 'Publish Year', 'Category', 'Barcode', 'Condition', 'Status', 'Branch'];
    const rows = result.rows.map(r => [
      `"${r.isbn}"`, `"${(r.title || '').replace(/"/g, '""')}"`, `"${(r.author || '').replace(/"/g, '""')}"`,
      `"${(r.publisher || '').replace(/"/g, '""')}"`, r.publishYear || '', `"${r.category || ''}"`,
      `"${r.barcode}"`, r.condition, r.status, `"${r.branchName}"`
    ]);

    const csvStr = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=book_catalog_${Date.now()}.csv`);
    res.status(200).send(csvStr);
  } catch (err) {
    console.error('Export books CSV error:', err);
    res.status(500).json({ error: 'Internal server error exporting book catalog CSV' });
  }
});

// POST /api/books/bulk-import — CSV Bulk Import
router.post('/bulk-import', requirePermission('BOOK_BULK_IMPORT'), requireFeature('CORE_BOOK_MANAGEMENT'), async (req, res) => {
  const { rows } = req.body;
  if (!Array.isArray(rows) || rows.length === 0) return res.status(400).json({ error: 'rows must be a non-empty array' });
  if (rows.length > 1000) return res.status(400).json({ error: 'Maximum 1000 rows per import' });

  const tenantResult = await pool.query('SELECT subscription_tier, subdomain FROM tenants WHERE id = $1', [req.tenantId]);
  if (tenantResult.rows.length === 0) return res.status(404).json({ error: 'Tenant not found' });
  const { subscription_tier: tier, subdomain } = tenantResult.rows[0];
  const isPremium = tier === 'premium';

  const branchResult = await pool.query('SELECT id FROM branches WHERE tenant_id = $1 ORDER BY created_at ASC LIMIT 1', [req.tenantId]);
  if (branchResult.rows.length === 0) return res.status(400).json({ error: 'No branch exists for this tenant yet' });
  const branchId = branchResult.rows[0].id;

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
        [req.tenantId, isbn, title, author, publisher || null, publishYear || null, category || null]
      );
      const bookId = bookResult.rows[0].id;

      const { floor, rack_number, shelf_number } = parseRackString(rack);
      const rackResult = await client.query(
        `INSERT INTO rack_locations (tenant_id, branch_id, floor, rack_number, shelf_number)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [req.tenantId, branchId, floor, rack_number, shelf_number]
      );

      const copyCount = Math.max(copies || 1, 1);
      for (let c = 1; c <= copyCount; c++) {
        const barcode = `BAR-${subdomain.toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}`;
        const rfidTag = isPremium ? `RFID-${Math.floor(100000 + Math.random() * 900000)}` : null;

        await client.query(
          `INSERT INTO book_copies (tenant_id, book_id, branch_id, rack_location_id, barcode, rfid_tag_id, copy_number, condition, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, 'new', 'available')`,
          [req.tenantId, bookId, branchId, rackResult.rows[0].id, barcode, rfidTag, c]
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
    tenantId: req.tenantId,
    userId: req.user.userId,
    action: 'BOOK_BULK_IMPORT',
    resourceType: 'books',
    details: { createdCount: created.length, failedCount: failed.length },
    ipAddress: req.ip
  });

  res.status(created.length > 0 ? 201 : 400).json({ created, failed });
});

// ---------------------------------------------------------------------------
// 2. GENERAL COLLECTION ROUTES (/ AND POST /)
// ---------------------------------------------------------------------------

// GET /api/books — list & search books catalog
router.get('/', requirePermission('BOOK_VIEW'), async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 200);
  const offset = (page - 1) * limit;

  const search = (req.query.search || req.query.q || '').trim();
  const category = (req.query.category || '').trim();
  const branchId = (req.query.branchId || '').trim();

  try {
    let whereClause = `WHERE b.tenant_id = $1 AND b.is_active = true`;
    const queryParams = [req.tenantId];

    if (search) {
      queryParams.push(`%${search}%`);
      const sIdx = queryParams.length;
      whereClause += ` AND (b.title ILIKE $${sIdx} OR b.isbn ILIKE $${sIdx} OR b.author ILIKE $${sIdx} OR b.publisher ILIKE $${sIdx} OR EXISTS (SELECT 1 FROM book_copies bc_s WHERE bc_s.book_id = b.id AND bc_s.barcode ILIKE $${sIdx}))`;
    }

    if (category) {
      queryParams.push(category);
      whereClause += ` AND b.category = $${queryParams.length}`;
    }

    if (branchId) {
      queryParams.push(branchId);
      whereClause += ` AND EXISTS (SELECT 1 FROM book_copies bc_b WHERE bc_b.book_id = b.id AND bc_b.branch_id = $${queryParams.length})`;
    }

    const countRes = await pool.query(`SELECT COUNT(DISTINCT b.id) FROM books b ${whereClause}`, queryParams);
    const total = parseInt(countRes.rows[0].count, 10);
    const totalPages = Math.ceil(total / limit) || 1;

    queryParams.push(limit, offset);
    const result = await pool.query(
      `SELECT
         b.id, b.isbn, b.title, b.subtitle, b.author, b.publisher, b.publish_year AS "publishYear",
         b.edition, b.language, b.category, b.subject, b.description, b.pages, b.price,
         b.is_digital AS "isDigital", b.created_at,
         (SELECT COUNT(*) FROM book_copies bc_t WHERE bc_t.book_id = b.id AND bc_t.tenant_id = $1) AS "totalCopies",
         (SELECT COUNT(*) FROM book_copies bc_a WHERE bc_a.book_id = b.id AND bc_a.tenant_id = $1 AND bc_a.status = 'available') AS "availableCopies",
         (SELECT COUNT(*) FROM book_copies bc_i WHERE bc_i.book_id = b.id AND bc_i.tenant_id = $1 AND bc_i.status = 'issued') AS "issuedCopies",
         (SELECT COUNT(*) FROM book_copies bc_r WHERE bc_r.book_id = b.id AND bc_r.tenant_id = $1 AND bc_r.status = 'reserved') AS "reservedCopies",
         (SELECT COUNT(*) FROM book_copies bc_d WHERE bc_d.book_id = b.id AND bc_d.tenant_id = $1 AND (bc_d.status = 'damaged' OR bc_d.condition = 'damaged')) AS "damagedCopies",
         COALESCE(
           json_agg(
             json_build_object(
               'id', bc.id,
               'barcode', bc.barcode,
               'rfidTag', bc.rfid_tag_id,
               'condition', bc.condition,
               'status', bc.status,
               'copyNumber', bc.copy_number,
               'branchId', bc.branch_id,
               'rack', CASE
                 WHEN rl.id IS NOT NULL THEN rl.floor || ' / Rack ' || rl.rack_number || ' / Shelf ' || rl.shelf_number
                 ELSE NULL
               END
             )
           ) FILTER (WHERE bc.id IS NOT NULL),
           '[]'
         ) AS copies
       FROM books b
       LEFT JOIN book_copies bc ON bc.book_id = b.id
       LEFT JOIN rack_locations rl ON rl.id = bc.rack_location_id
       ${whereClause}
       GROUP BY b.id
       ORDER BY b.created_at DESC
       LIMIT $${queryParams.length - 1} OFFSET $${queryParams.length}`,
      queryParams
    );

    if (req.query.paginate === 'true') {
      return res.json({
        data: result.rows,
        pagination: { page, limit, total, totalPages }
      });
    }

    res.json(result.rows);
  } catch (err) {
    console.error('List books error:', err);
    res.status(500).json({ error: 'Internal server error while listing books' });
  }
});

// POST /api/books — create catalog entry and initial physical copies
router.post('/', requirePermission('BOOK_CREATE'), requireFeature('CORE_BOOK_MANAGEMENT'), async (req, res) => {
  const parsed = bookCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ code: 'VALIDATION_ERROR', error: 'Invalid input', details: parsed.error.flatten().fieldErrors });
  }

  const { isbn, title, subtitle, author, publisher, publishYear, edition, language, category, subject, description, pages, price, branchId: reqBranchId, shelfId, rack, count } = parsed.data;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Duplicate ISBN check within tenant
    const isbnCheck = await client.query('SELECT id FROM books WHERE tenant_id = $1 AND isbn = $2 AND is_active = true', [req.tenantId, isbn]);
    if (isbnCheck.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ code: 'DUPLICATE_ISBN', error: `A book with ISBN ${isbn} already exists in your catalog.` });
    }

    const tenantResult = await client.query('SELECT subscription_tier, subdomain FROM tenants WHERE id = $1', [req.tenantId]);
    if (tenantResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Tenant not found' });
    }
    const { subscription_tier: tier, subdomain } = tenantResult.rows[0];
    const isPremium = tier === 'premium';

    let targetShelfId = shelfId || null;
    let branchId = reqBranchId || null;

    if (targetShelfId) {
      const sRes = await client.query('SELECT id, branch_id FROM shelves WHERE id = $1 AND tenant_id = $2', [targetShelfId, req.tenantId]);
      if (sRes.rows.length > 0) {
        branchId = sRes.rows[0].branch_id;
      }
    }

    if (!branchId) {
      const bRes = await client.query('SELECT id FROM branches WHERE tenant_id = $1 ORDER BY created_at ASC LIMIT 1', [req.tenantId]);
      if (bRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'No branch exists for this tenant yet. Please create a branch first.' });
      }
      branchId = bRes.rows[0].id;
    }

    const bookResult = await client.query(
      `INSERT INTO books (tenant_id, isbn, title, subtitle, author, publisher, publish_year, edition, language, category, subject, description, pages, price, is_digital)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
       RETURNING id, isbn, title, subtitle, author, publisher, publish_year AS "publishYear", edition, language, category, subject, description, pages, price, created_at`,
      [req.tenantId, isbn, title, subtitle || null, author, publisher || null, publishYear || null, edition || null, language || 'English', category || null, subject || null, description || null, pages || null, price || 0, isPremium]
    );
    const book = bookResult.rows[0];

    // Create rack location if specified
    let rackLocationId = null;
    if (rack) {
      const { floor, rack_number, shelf_number } = parseRackString(rack);
      const rackRes = await client.query(
        `INSERT INTO rack_locations (tenant_id, branch_id, floor, rack_number, shelf_number)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [req.tenantId, branchId, floor, rack_number, shelf_number]
      );
      rackLocationId = rackRes.rows[0].id;
    }

    // Generate physical copies with unique barcodes
    const createdCopies = [];
    const copyCount = Math.max(count || 1, 1);

    for (let i = 1; i <= copyCount; i++) {
      const barcode = `BAR-${subdomain.toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}`;
      const rfidTag = isPremium ? `RFID-${Math.floor(100000 + Math.random() * 900000)}` : null;

      const copyRes = await client.query(
        `INSERT INTO book_copies (tenant_id, book_id, branch_id, rack_location_id, shelf_id, barcode, rfid_tag_id, copy_number, condition, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'new', 'available')
         RETURNING id, barcode, rfid_tag_id AS "rfidTag", copy_number AS "copyNumber", condition, status`,
        [req.tenantId, book.id, branchId, rackLocationId, targetShelfId, barcode, rfidTag, i]
      );
      createdCopies.push({
        ...copyRes.rows[0],
        rack: rack || null,
        shelfId: targetShelfId
      });
    }

    await client.query('COMMIT');

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'BOOK_CREATE',
      resourceType: 'books',
      resourceId: book.id,
      details: { title, isbn, copyCount },
      ipAddress: req.ip
    });

    res.status(201).json({ ...book, copies: createdCopies });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Create book error:', err);
    res.status(500).json({ error: 'Internal server error while creating book' });
  } finally {
    client.release();
  }
});

// ---------------------------------------------------------------------------
// 3. PARAMETERIZED ROUTES BY BOOK ID (MUST COME LAST)
// ---------------------------------------------------------------------------

// PUT /api/books/:id — Edit / Update Book Metadata
router.put('/:id', requirePermission('BOOK_UPDATE'), requireFeature('CORE_BOOK_MANAGEMENT'), async (req, res) => {
  const parsed = bookUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ code: 'VALIDATION_ERROR', error: 'Invalid input', details: parsed.error.flatten().fieldErrors });
  }

  const d = parsed.data;

  try {
    const result = await pool.query(
      `UPDATE books
       SET title = COALESCE($1, title),
           subtitle = COALESCE($2, subtitle),
           author = COALESCE($3, author),
           publisher = COALESCE($4, publisher),
           publish_year = COALESCE($5, publish_year),
           edition = COALESCE($6, edition),
           language = COALESCE($7, language),
           category = COALESCE($8, category),
           subject = COALESCE($9, subject),
           description = COALESCE($10, description),
           pages = COALESCE($11, pages),
           price = COALESCE($12, price)
       WHERE id = $13 AND tenant_id = $14 AND is_active = true
       RETURNING id, isbn, title, subtitle, author, publisher, publish_year AS "publishYear",
                 edition, language, category, subject, description, pages, price`,
      [
        d.title || null, d.subtitle || null, d.author || null, d.publisher || null, d.publishYear || null,
        d.edition || null, d.language || null, d.category || null, d.subject || null,
        d.description || null, d.pages || null, d.price || null,
        req.params.id, req.tenantId
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'BOOK_UPDATE',
      resourceType: 'books',
      resourceId: req.params.id,
      details: d,
      ipAddress: req.ip
    });

    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '22P02') return res.status(404).json({ error: 'Book not found' });
    console.error('Update book error:', err);
    res.status(500).json({ error: 'Internal server error while updating book' });
  }
});

// POST /api/books/:id/copies — Add Physical Copies
router.post('/:id/copies', requirePermission('BOOK_UPDATE'), requireFeature('CORE_BOOK_MANAGEMENT'), async (req, res) => {
  const parsed = copyAddSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ code: 'VALIDATION_ERROR', error: 'Invalid input', details: parsed.error.flatten().fieldErrors });
  }

  const { branchId: reqBranchId, shelfId, rack, condition, count, customBarcodes } = parsed.data;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const bookRes = await client.query('SELECT id, title FROM books WHERE id = $1 AND tenant_id = $2 AND is_active = true', [req.params.id, req.tenantId]);
    if (bookRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Book not found' });
    }

    const tenantRes = await client.query('SELECT subdomain FROM tenants WHERE id = $1', [req.tenantId]);
    const subdomain = tenantRes.rows[0].subdomain;

    let targetShelfId = shelfId || null;
    let branchId = reqBranchId || null;

    if (targetShelfId) {
      const sRes = await client.query('SELECT id, branch_id FROM shelves WHERE id = $1 AND tenant_id = $2', [targetShelfId, req.tenantId]);
      if (sRes.rows.length > 0) {
        branchId = sRes.rows[0].branch_id;
      }
    }

    if (!branchId) {
      const bRes = await client.query('SELECT id FROM branches WHERE tenant_id = $1 ORDER BY created_at ASC LIMIT 1', [req.tenantId]);
      branchId = bRes.rows[0]?.id;
    }

    let rackLocationId = null;
    if (rack) {
      const { floor, rack_number, shelf_number } = parseRackString(rack);
      const rackRes = await client.query(
        `INSERT INTO rack_locations (tenant_id, branch_id, floor, rack_number, shelf_number)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [req.tenantId, branchId, floor, rack_number, shelf_number]
      );
      rackLocationId = rackRes.rows[0].id;
    }

    const maxCopyRes = await client.query('SELECT COALESCE(MAX(copy_number), 0) AS max_num FROM book_copies WHERE book_id = $1 AND tenant_id = $2', [req.params.id, req.tenantId]);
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
        [req.tenantId, req.params.id, branchId, rackLocationId, targetShelfId, barcode, currentCopyNum, condition]
      );
      addedCopies.push(copyRes.rows[0]);
    }

    await client.query('COMMIT');

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'BOOK_COPY_ADD',
      resourceType: 'books',
      resourceId: req.params.id,
      details: { addedCount: addedCopies.length },
      ipAddress: req.ip
    });

    res.status(201).json({ bookId: req.params.id, addedCopies });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(409).json({ error: 'One of the provided barcodes already exists for this tenant.' });
    }
    console.error('Add copy error:', err);
    res.status(500).json({ error: 'Internal server error while adding physical copy' });
  } finally {
    client.release();
  }
});

// GET /api/books/:id — single book detail
router.get('/:id', requirePermission('BOOK_VIEW'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         b.id, b.isbn, b.title, b.subtitle, b.author, b.publisher, b.publish_year AS "publishYear",
         b.edition, b.language, b.category, b.subject, b.description, b.pages, b.price,
         b.is_digital AS "isDigital", b.created_at,
         (SELECT COUNT(*) FROM book_copies bc_t WHERE bc_t.book_id = b.id AND bc_t.tenant_id = $2) AS "totalCopies",
         (SELECT COUNT(*) FROM book_copies bc_a WHERE bc_a.book_id = b.id AND bc_a.tenant_id = $2 AND bc_a.status = 'available') AS "availableCopies",
         (SELECT COUNT(*) FROM book_copies bc_i WHERE bc_i.book_id = b.id AND bc_i.tenant_id = $2 AND bc_i.status = 'issued') AS "issuedCopies",
         COALESCE(
           json_agg(
             json_build_object(
               'id', bc.id,
               'barcode', bc.barcode,
               'rfidTag', bc.rfid_tag_id,
               'copyNumber', bc.copy_number,
               'condition', bc.condition,
               'status', bc.status,
               'branchId', bc.branch_id,
               'branchName', br.name,
               'rack', CASE
                 WHEN rl.id IS NOT NULL THEN rl.floor || ' / Rack ' || rl.rack_number || ' / Shelf ' || rl.shelf_number
                 ELSE 'Unassigned'
               END
             )
           ) FILTER (WHERE bc.id IS NOT NULL),
           '[]'
         ) AS copies
       FROM books b
       LEFT JOIN book_copies bc ON bc.book_id = b.id
       LEFT JOIN branches br ON br.id = bc.branch_id
       LEFT JOIN rack_locations rl ON rl.id = bc.rack_location_id
       WHERE b.id = $1 AND b.tenant_id = $2 AND b.is_active = true
       GROUP BY b.id`,
      [req.params.id, req.tenantId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '22P02') return res.status(404).json({ error: 'Book not found' });
    console.error('Get book error:', err);
    res.status(500).json({ error: 'Internal server error while fetching book' });
  }
});

// DELETE /api/books/:id — archive book
router.delete('/:id', requirePermission('BOOK_DELETE'), async (req, res) => {
  try {
    const issuedCheck = await pool.query(
      `SELECT COUNT(*) AS count FROM book_copies bc
       JOIN circulation_records cr ON cr.copy_id = bc.id
       WHERE bc.book_id = $1 AND bc.tenant_id = $2 AND cr.status IN ('issued', 'overdue')`,
      [req.params.id, req.tenantId]
    );
    if (parseInt(issuedCheck.rows[0].count) > 0) {
      return res.status(409).json({ error: 'Cannot archive a book with copies currently issued. Wait for all copies to be returned first.' });
    }

    const result = await pool.query(`UPDATE books SET is_active = false WHERE id = $1 AND tenant_id = $2 RETURNING id`, [req.params.id, req.tenantId]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'BOOK_ARCHIVE',
      resourceType: 'books',
      resourceId: req.params.id,
      details: {},
      ipAddress: req.ip
    });

    res.json({ id: req.params.id, archived: true });
  } catch (err) {
    if (err.code === '22P02') return res.status(404).json({ error: 'Book not found' });
    console.error('Archive book error:', err);
    res.status(500).json({ error: 'Internal server error while archiving book' });
  }
});

module.exports = router;
