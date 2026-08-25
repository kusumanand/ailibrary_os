const express = require('express');
const pool = require('../db/pool');
const { authenticate, requireTenant, requirePermission, requireFeature } = require('../middleware/rbac');
const { logAction } = require('../utils/audit');
const { z } = require('zod');

const router = express.Router();

const bookCreateSchema = z.object({
  isbn: z.string().min(1).max(50),
  title: z.string().min(1).max(500),
  author: z.string().min(1).max(300),
  publisher: z.string().max(300).optional().nullable(),
  publishYear: z.number().int().min(0).max(2200).optional().nullable(),
  category: z.string().max(150).optional().nullable(),
  rack: z.string().max(200).optional().nullable()
});

const bookUpdateSchema = z.object({
  title: z.string().min(1).max(500),
  author: z.string().min(1).max(300),
  publisher: z.string().max(300).optional().nullable(),
  publishYear: z.number().int().min(0).max(2200).optional().nullable(),
  category: z.string().max(150).optional().nullable()
});

const bookImportRowSchema = z.object({
  isbn: z.string().min(1).max(50),
  title: z.string().min(1).max(500),
  author: z.string().min(1).max(300),
  publisher: z.string().max(300).optional().nullable(),
  publishYear: z.number().int().min(0).max(2200).optional().nullable(),
  category: z.string().max(150).optional().nullable(),
  rack: z.string().max(200).optional().nullable()
});

router.use(authenticate, requireTenant);

function parseRackString(rackStr) {
  const parts = (rackStr || '').split('/').map((s) => s.trim()).filter(Boolean);
  const stripPrefix = (value, prefix) =>
    value && value.toLowerCase().startsWith(prefix.toLowerCase())
      ? value.slice(prefix.length).trim()
      : value;

  return {
    floor: parts[0] || 'Unassigned',
    rack_number: stripPrefix(parts[1], 'Rack') || 'N/A',
    shelf_number: stripPrefix(parts[2], 'Shelf') || 'N/A'
  };
}

// GET /api/books — list all books for the caller's tenant
router.get('/', requirePermission('BOOK_VIEW'), async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(
    Math.max(parseInt(req.query.limit, 10) || 50, 1),
    200
  );
  const offset = (page - 1) * limit;

  try {
    const result = await pool.query(
      `SELECT
         b.id, b.isbn, b.title, b.author, b.publisher, b.publish_year AS "publishYear",
         b.category, b.is_digital AS "isDigital", b.created_at,
         COALESCE(
           json_agg(
             json_build_object(
               'id', bc.id,
               'barcode', bc.barcode,
               'rfidTag', bc.rfid_tag_id,
               'condition', bc.condition,
               'status', bc.status,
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
       WHERE b.tenant_id = $1 AND b.is_active = true
       GROUP BY b.id
       ORDER BY b.created_at DESC
       LIMIT $2 OFFSET $3`,
       [req.tenantId, limit, offset]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('List books error:', err);
    res.status(500).json({ error: 'Internal server error while listing books' });
  }
});

// POST /api/books — create a book
router.post('/', requirePermission('BOOK_CREATE'), requireFeature('CORE_BOOK_MANAGEMENT'), async (req, res) => {
  const parsed = bookCreateSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      error: 'Invalid input',
      details: parsed.error.flatten().fieldErrors
    });
  }

  const {
    isbn,
    title,
    author,
    category,
    publisher,
    publishYear,
    rack
  } = parsed.data;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const tenantResult = await client.query('SELECT subscription_tier FROM tenants WHERE id = $1', [req.tenantId]);
    if (tenantResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Tenant not found' });
    }
    const tier = tenantResult.rows[0].subscription_tier;
    const isPremium = tier === 'premium';

    const bookResult = await client.query(
      `INSERT INTO books (tenant_id, isbn, title, author, publisher, publish_year, category, is_digital)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, isbn, title, author, publisher, publish_year AS "publishYear", category, is_digital AS "isDigital", created_at`,
      [req.tenantId, isbn, title, author, publisher || null, publishYear || null, category || null, isPremium]
    );
    const book = bookResult.rows[0];

    const branchResult = await client.query(
      'SELECT id FROM branches WHERE tenant_id = $1 ORDER BY created_at ASC LIMIT 1',
      [req.tenantId]
    );
    if (branchResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'No branch exists for this tenant yet — create a branch before adding books' });
    }
    const branchId = branchResult.rows[0].id;

    const { floor, rack_number, shelf_number } = parseRackString(rack);
    const rackResult = await client.query(
      `INSERT INTO rack_locations (tenant_id, branch_id, floor, rack_number, shelf_number)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [req.tenantId, branchId, floor, rack_number, shelf_number]
    );
    const rackLocationId = rackResult.rows[0].id;

    const tenantRow = await client.query('SELECT subdomain FROM tenants WHERE id = $1', [req.tenantId]);
    const subdomain = tenantRow.rows[0].subdomain;
    const barcode = `BAR-${subdomain.toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const rfidTag = isPremium ? `RFID-${Math.floor(10000 + Math.random() * 90000)}` : null;

    const copyResult = await client.query(
      `INSERT INTO book_copies (tenant_id, book_id, branch_id, rack_location_id, barcode, rfid_tag_id, condition, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'new', 'available')
       RETURNING id, barcode, rfid_tag_id AS "rfidTag", condition, status`,
      [req.tenantId, book.id, branchId, rackLocationId, barcode, rfidTag]
    );

    await client.query('COMMIT');

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'BOOK_CREATE',
      resourceType: 'books',
      resourceId: book.id,
      details: { title: book.title, isbn: book.isbn },
      ipAddress: req.ip
    });

    res.status(201).json({
      ...book,
      copies: [{ ...copyResult.rows[0], rack: rack || null }]
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Create book error:', err);
    res.status(500).json({ error: 'Internal server error while creating book' });
  } finally {
    client.release();
  }
});

// GET /api/books/:id — single book detail
router.get('/:id', requirePermission('BOOK_VIEW'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         b.id,
         b.isbn,
         b.title,
         b.author,
         b.publisher,
         b.publish_year AS "publishYear",
         b.category,
         b.is_digital AS "isDigital",
         b.created_at,
         COALESCE(
           json_agg(
             json_build_object(
               'id', bc.id,
               'barcode', bc.barcode,
               'rfidTag', bc.rfid_tag_id,
               'condition', bc.condition,
               'status', bc.status,
               'rack',
                 CASE
                   WHEN rl.id IS NOT NULL
                   THEN rl.floor || ' / Rack ' || rl.rack_number || ' / Shelf ' || rl.shelf_number
                   ELSE NULL
                 END
             )
           ) FILTER (WHERE bc.id IS NOT NULL),
           '[]'
         ) AS copies
       FROM books b
       LEFT JOIN book_copies bc ON bc.book_id = b.id
       LEFT JOIN rack_locations rl ON rl.id = bc.rack_location_id
       WHERE b.id = $1
         AND b.tenant_id = $2
         AND b.is_active = true
       GROUP BY b.id`,
      [req.params.id, req.tenantId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Book not found'
      });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Get book error:', err);
    res.status(500).json({
      error: 'Internal server error while fetching book'
    });
  }
});

// PUT /api/books/:id — update book metadata
router.put('/:id', requirePermission('BOOK_UPDATE'), requireFeature('CORE_BOOK_MANAGEMENT'), async (req, res) => {
  const parsed = bookUpdateSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      error: 'Invalid input',
      details: parsed.error.flatten().fieldErrors
    });
  }

  const {
    title,
    author,
    publisher,
    publishYear,
    category
  } = parsed.data;

  try {
    const result = await pool.query(
      `UPDATE books
       SET title = $1, author = $2, publisher = $3, publish_year = $4, category = $5
       WHERE id = $6 AND tenant_id = $7
       RETURNING id, isbn, title, author, publisher, publish_year AS "publishYear", category, is_digital AS "isDigital", created_at`,
      [title, author, publisher || null, publishYear || null, category || null, req.params.id, req.tenantId]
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
      details: { title },
      ipAddress: req.ip
    });

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Update book error:', err);
    res.status(500).json({ error: 'Internal server error while updating book' });
  }
});

// DELETE /api/books/:id — soft-delete (archive) a book.
// Hard-deleting would cascade through book_copies -> circulation_records
// via existing FK constraints and destroy real borrowing history, so we
// deactivate instead. Active/issued copies block archival.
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

    const result = await pool.query(
      `UPDATE books SET is_active = false WHERE id = $1 AND tenant_id = $2 RETURNING id`,
      [req.params.id, req.tenantId]
    );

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
    console.error('Archive book error:', err);
    res.status(500).json({ error: 'Internal server error while archiving book' });
  }
});

// POST /api/books/bulk-import — CSV bulk import.
// Expects { rows: [{ isbn, title, author, publisher, publishYear, category, rack }, ...] }
// The frontend is responsible for parsing the CSV file into this JSON shape
// (e.g. with PapaParse) before calling this endpoint.
router.post('/bulk-import', requirePermission('BOOK_BULK_IMPORT'), requireFeature('CORE_BOOK_MANAGEMENT'), async (req, res) => {
  const { rows } = req.body;

  if (!Array.isArray(rows) || rows.length === 0) {
    return res.status(400).json({ error: 'rows must be a non-empty array' });
  }
  if (rows.length > 1000) {
    return res.status(400).json({ error: 'Maximum 1000 rows per import' });
  }

  const tenantResult = await pool.query('SELECT subscription_tier FROM tenants WHERE id = $1', [req.tenantId]);
  if (tenantResult.rows.length === 0) {
    return res.status(404).json({ error: 'Tenant not found' });
  }
  const isPremium = tenantResult.rows[0].subscription_tier === 'premium';

  const branchResult = await pool.query(
    'SELECT id FROM branches WHERE tenant_id = $1 ORDER BY created_at ASC LIMIT 1',
    [req.tenantId]
  );
  if (branchResult.rows.length === 0) {
    return res.status(400).json({ error: 'No branch exists for this tenant yet — create a branch before importing books' });
  }
  const branchId = branchResult.rows[0].id;

  const tenantRow = await pool.query('SELECT subdomain FROM tenants WHERE id = $1', [req.tenantId]);
  const subdomain = tenantRow.rows[0].subdomain;

  const created = [];
  const failed = [];

  for (const [index, row] of rows.entries()) {

    const parsed = bookImportRowSchema.safeParse(row);

    if (!parsed.success) {
     failed.push({
      index,
      reason: 'Invalid input',
      details: parsed.error.flatten().fieldErrors
     });
     continue;
  }

  const {
    isbn,
    title,
    author,
    publisher,
    publishYear,
    category,
    rack
  } = parsed.data;

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const bookResult = await client.query(
        `INSERT INTO books (tenant_id, isbn, title, author, publisher, publish_year, category, is_digital)
         VALUES ($1, $2, $3, $4, $5, $6, $7, false)
         RETURNING id`,
        [req.tenantId, isbn, title, author, publisher || null, publishYear || null, category || null]
      );
      const bookId = bookResult.rows[0].id;

      const { floor, rack_number, shelf_number } = parseRackString(rack);
      const rackResult = await client.query(
        `INSERT INTO rack_locations (tenant_id, branch_id, floor, rack_number, shelf_number)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [req.tenantId, branchId, floor, rack_number, shelf_number]
      );

      const barcode = `BAR-${subdomain.toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}`;
      const rfidTag = isPremium ? `RFID-${Math.floor(100000 + Math.random() * 900000)}` : null;

      await client.query(
        `INSERT INTO book_copies (tenant_id, book_id, branch_id, rack_location_id, barcode, rfid_tag_id, condition, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'new', 'available')`,
        [req.tenantId, bookId, branchId, rackResult.rows[0].id, barcode, rfidTag]
      );

      await client.query('COMMIT');
      created.push({ index, id: bookId, title });
    } catch (err) {
      await client.query('ROLLBACK');
      failed.push({ index, reason: err.code === '23505' ? 'Duplicate barcode, retry' : 'Insert failed' });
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

module.exports = router;
