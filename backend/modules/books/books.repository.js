const pool = require('../../db/pool');

/**
 * Books Repository
 * Single Responsibility: Pure database queries for the books catalog & copies.
 */
class BooksRepository {
  async getDashboardMetrics(tenantId, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bId = isUuid ? branchId : null;
    const bFilter = bId ? `AND bc.branch_id = '${bId}'` : '';
    const bFilterCr = bId ? `AND cr.branch_id = '${bId}'` : '';

    const statsRes = await pool.query(
      `SELECT
         (SELECT COUNT(*) FROM books WHERE tenant_id = $1 AND is_active = true ${bId ? `AND EXISTS (SELECT 1 FROM book_copies bc WHERE bc.book_id = books.id AND bc.branch_id = '${bId}')` : ''}) AS "totalBooks",
         (SELECT COUNT(*) FROM book_copies bc JOIN books b ON b.id = bc.book_id WHERE bc.tenant_id = $1 AND b.is_active = true AND bc.status != 'withdrawn' ${bFilter}) AS "totalCopies",
         (SELECT COUNT(*) FROM book_copies bc JOIN books b ON b.id = bc.book_id WHERE bc.tenant_id = $1 AND b.is_active = true AND bc.status = 'available' ${bFilter}) AS "availableCopies",
         (SELECT COUNT(*) FROM book_copies bc JOIN books b ON b.id = bc.book_id WHERE bc.tenant_id = $1 AND b.is_active = true AND bc.status = 'issued' ${bFilter}) AS "issuedCopies",
         (SELECT COUNT(*) FROM book_copies bc JOIN books b ON b.id = bc.book_id WHERE bc.tenant_id = $1 AND b.is_active = true AND bc.status = 'reserved' ${bFilter}) AS "reservedCopies",
         (SELECT COUNT(*) FROM circulation_records cr JOIN book_copies bc ON bc.id = cr.copy_id JOIN books b ON b.id = bc.book_id WHERE cr.tenant_id = $1 AND b.is_active = true AND cr.status IN ('issued', 'overdue') AND cr.due_date < CURRENT_DATE ${bFilterCr}) AS "overdueCopies",
         (SELECT COUNT(*) FROM book_copies bc JOIN books b ON b.id = bc.book_id WHERE bc.tenant_id = $1 AND b.is_active = true AND (bc.status = 'lost' OR bc.condition = 'lost') ${bFilter}) AS "lostCopies",
         (SELECT COUNT(*) FROM book_copies bc JOIN books b ON b.id = bc.book_id WHERE bc.tenant_id = $1 AND b.is_active = true AND (bc.status = 'damaged' OR bc.condition = 'damaged') ${bFilter}) AS "damagedCopies",
         (SELECT COUNT(DISTINCT category) FROM books WHERE tenant_id = $1 AND category IS NOT NULL AND is_active = true) AS "totalCategories",
         (SELECT COUNT(DISTINCT author) FROM books WHERE tenant_id = $1 AND author IS NOT NULL AND is_active = true) AS "totalAuthors",
         (SELECT COUNT(DISTINCT publisher) FROM books WHERE tenant_id = $1 AND publisher IS NOT NULL AND is_active = true) AS "totalPublishers"`,
      [tenantId]
    );

    const row = statsRes.rows[0] || {};
    return {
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
  }

  async lookupBarcode(tenantId, barcode) {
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
      [tenantId, barcode]
    );
    return result.rows[0] || null;
  }

  async findCopyById(tenantId, copyId) {
    const res = await pool.query(
      `SELECT bc.id, bc.status, bc.branch_id FROM book_copies bc WHERE bc.id = $1 AND bc.tenant_id = $2`,
      [copyId, tenantId]
    );
    return res.rows[0] || null;
  }

  async updateCopyRecord(tenantId, copyId, { branchId, rackLocationId, condition, status }) {
    const result = await pool.query(
      `UPDATE book_copies
       SET branch_id = COALESCE($1, branch_id),
           rack_location_id = COALESCE($2, rack_location_id),
           condition = COALESCE($3, condition),
           status = COALESCE($4, status)
       WHERE id = $5 AND tenant_id = $6
       RETURNING id, barcode, condition, status, branch_id AS "branchId"`,
      [branchId || null, rackLocationId || null, condition || null, status || null, copyId, tenantId]
    );
    return result.rows[0] || null;
  }

  async checkDuplicateBarcode(tenantId, barcode, excludeCopyId) {
    const res = await pool.query(
      'SELECT id FROM book_copies WHERE tenant_id = $1 AND barcode = $2 AND id != $3',
      [tenantId, barcode, excludeCopyId]
    );
    return res.rows.length > 0;
  }

  async updateBarcode(tenantId, copyId, newBarcode) {
    const result = await pool.query(
      `UPDATE book_copies SET barcode = $1 WHERE id = $2 AND tenant_id = $3 RETURNING id, barcode, condition, status`,
      [newBarcode, copyId, tenantId]
    );
    return result.rows[0] || null;
  }

  async getBarcodePrintData(tenantId, copyIds) {
    const tenantRes = await pool.query('SELECT name FROM tenants WHERE id = $1', [tenantId]);
    const libraryName = tenantRes.rows[0]?.name || 'Library System';

    const copiesRes = await pool.query(
      `SELECT bc.id AS "copyId", bc.barcode, bc.copy_number AS "copyNumber",
              b.title AS "bookTitle", b.author AS "bookAuthor", b.isbn,
              br.name AS "branchName"
       FROM book_copies bc
       JOIN books b ON b.id = bc.book_id
       JOIN branches br ON br.id = bc.branch_id
       WHERE bc.tenant_id = $1 AND bc.id = ANY($2::uuid[])`,
      [tenantId, copyIds]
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

    return { libraryName, labels };
  }

  async getExportCatalogRows(tenantId, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bId = isUuid ? branchId : null;
    const bFilter = bId ? `AND bc.branch_id = '${bId}'` : '';
    const result = await pool.query(
      `SELECT b.isbn, b.title, b.author, b.publisher, b.publish_year AS "publishYear", b.category,
              bc.barcode, bc.condition, bc.status, br.name AS "branchName"
       FROM books b
       JOIN book_copies bc ON bc.book_id = b.id
       JOIN branches br ON br.id = bc.branch_id
       WHERE b.tenant_id = $1 AND b.is_active = true ${bFilter}
       ORDER BY b.title ASC`,
      [tenantId]
    );
    return result.rows;
  }

  async getBooksCatalog(tenantId, { search, category, branchId, page = 1, limit = 50 }) {
    const offset = (page - 1) * limit;
    let whereClause = `WHERE b.tenant_id = $1 AND b.is_active = true`;
    const queryParams = [tenantId];

    if (search) {
      queryParams.push(`%${search}%`);
      const sIdx = queryParams.length;
      whereClause += ` AND (b.title ILIKE $${sIdx} OR b.isbn ILIKE $${sIdx} OR b.author ILIKE $${sIdx} OR b.publisher ILIKE $${sIdx} OR EXISTS (SELECT 1 FROM book_copies bc_s WHERE bc_s.book_id = b.id AND bc_s.barcode ILIKE $${sIdx}))`;
    }

    if (category) {
      queryParams.push(category);
      whereClause += ` AND b.category = $${queryParams.length}`;
    }

    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bId = isUuid ? branchId : null;

    if (bId) {
      queryParams.push(bId);
      whereClause += ` AND EXISTS (SELECT 1 FROM book_copies bc_b WHERE bc_b.book_id = b.id AND bc_b.branch_id = $${queryParams.length})`;
    }

    const countRes = await pool.query(`SELECT COUNT(DISTINCT b.id) FROM books b ${whereClause}`, queryParams);
    const total = parseInt(countRes.rows[0].count, 10);
    const totalPages = Math.ceil(total / limit) || 1;

    const bcSubFilter = bId ? `AND bc_sub.branch_id = '${bId}'` : '';
    const bcJoinFilter = bId ? `AND bc.branch_id = '${bId}'` : '';

    queryParams.push(limit, offset);
    const result = await pool.query(
      `SELECT
         b.id, b.isbn, b.title, b.subtitle, b.author, b.publisher, b.publish_year AS "publishYear",
         b.edition, b.language, b.category, b.subject, b.description, b.pages, b.price,
         b.is_digital AS "isDigital", b.created_at,
         (SELECT COUNT(*) FROM book_copies bc_sub WHERE bc_sub.book_id = b.id AND bc_sub.tenant_id = $1 ${bcSubFilter}) AS "totalCopies",
         (SELECT COUNT(*) FROM book_copies bc_sub WHERE bc_sub.book_id = b.id AND bc_sub.tenant_id = $1 ${bcSubFilter} AND bc_sub.status = 'available') AS "availableCopies",
         (SELECT COUNT(*) FROM book_copies bc_sub WHERE bc_sub.book_id = b.id AND bc_sub.tenant_id = $1 ${bcSubFilter} AND bc_sub.status = 'issued') AS "issuedCopies",
         (SELECT COUNT(*) FROM book_copies bc_sub WHERE bc_sub.book_id = b.id AND bc_sub.tenant_id = $1 ${bcSubFilter} AND bc_sub.status = 'reserved') AS "reservedCopies",
         (SELECT COUNT(*) FROM book_copies bc_sub WHERE bc_sub.book_id = b.id AND bc_sub.tenant_id = $1 ${bcSubFilter} AND (bc_sub.status = 'damaged' OR bc_sub.condition = 'damaged')) AS "damagedCopies",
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
               'branchName', br.name,
               'branchCode', br.code,
               'rack', CASE
                 WHEN rl.id IS NOT NULL THEN rl.floor || ' / Rack ' || rl.rack_number || ' / Shelf ' || rl.shelf_number
                 ELSE NULL
               END
             )
           ) FILTER (WHERE bc.id IS NOT NULL),
           '[]'
         ) AS copies
       FROM books b
       LEFT JOIN book_copies bc ON bc.book_id = b.id ${bcJoinFilter}
       LEFT JOIN branches br ON br.id = bc.branch_id
       LEFT JOIN rack_locations rl ON rl.id = bc.rack_location_id
       ${whereClause}
       GROUP BY b.id
       ORDER BY b.created_at DESC
       LIMIT $${queryParams.length - 1} OFFSET $${queryParams.length}`,
      queryParams
    );

    return { rows: result.rows, total, totalPages, page, limit };
  }

  async findBookDetail(tenantId, bookId, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bId = isUuid ? branchId : null;
    const bcFilter = bId ? `AND bc.branch_id = '${bId}'` : '';
    const bcSubFilter = bId ? `AND bc_t.branch_id = '${bId}'` : '';
    const bcSubAvail = bId ? `AND bc_a.branch_id = '${bId}'` : '';
    const bcSubIss = bId ? `AND bc_i.branch_id = '${bId}'` : '';

    const result = await pool.query(
      `SELECT
         b.id, b.isbn, b.title, b.subtitle, b.author, b.publisher, b.publish_year AS "publishYear",
         b.edition, b.language, b.category, b.subject, b.description, b.pages, b.price,
         b.is_digital AS "isDigital", b.created_at,
         (SELECT COUNT(*) FROM book_copies bc_t WHERE bc_t.book_id = b.id AND bc_t.tenant_id = $2 ${bcSubFilter}) AS "totalCopies",
         (SELECT COUNT(*) FROM book_copies bc_a WHERE bc_a.book_id = b.id AND bc_a.tenant_id = $2 AND bc_a.status = 'available' ${bcSubAvail}) AS "availableCopies",
         (SELECT COUNT(*) FROM book_copies bc_i WHERE bc_i.book_id = b.id AND bc_i.tenant_id = $2 AND bc_i.status = 'issued' ${bcSubIss}) AS "issuedCopies",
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
       LEFT JOIN book_copies bc ON bc.book_id = b.id ${bcFilter}
       LEFT JOIN branches br ON br.id = bc.branch_id
       LEFT JOIN rack_locations rl ON rl.id = bc.rack_location_id
       WHERE b.id = $1 AND b.tenant_id = $2 AND b.is_active = true
       GROUP BY b.id`,
      [bookId, tenantId]
    );
    return result.rows[0] || null;
  }

  async checkExistingIsbn(tenantId, isbn) {
    const existing = await pool.query(
      `SELECT id FROM books WHERE tenant_id = $1 AND isbn = $2 AND is_active = true`,
      [tenantId, isbn]
    );
    return existing.rows.length > 0;
  }

  async checkIssuedCopies(tenantId, bookId) {
    const issuedCheck = await pool.query(
      `SELECT COUNT(*) AS count FROM book_copies bc
       JOIN circulation_records cr ON cr.copy_id = bc.id
       WHERE bc.book_id = $1 AND bc.tenant_id = $2 AND cr.status IN ('issued', 'overdue')`,
      [bookId, tenantId]
    );
    return parseInt(issuedCheck.rows[0].count, 10) > 0;
  }

  async archiveBook(tenantId, bookId) {
    const result = await pool.query(
      `UPDATE books SET is_active = false WHERE id = $1 AND tenant_id = $2 RETURNING id`,
      [bookId, tenantId]
    );
    if (result.rows[0]) {
      await pool.query(
        `UPDATE book_copies SET status = 'withdrawn' WHERE book_id = $1 AND tenant_id = $2 AND status != 'issued'`,
        [bookId, tenantId]
      );
    }
    return result.rows[0] || null;
  }
}

module.exports = new BooksRepository();
