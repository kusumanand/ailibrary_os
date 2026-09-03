const pool = require('../../db/pool');

/**
 * Book Copies Repository
 * Single Responsibility: Database queries and operations for book copies and barcode sheets.
 */
class BookCopiesRepository {
  async listCopies(tenantId, { search, bookId, effectiveBranchId, status, condition, limit, offset }) {
    let query = `
      SELECT bc.id, bc.barcode, bc.rfid_tag_id AS "rfidTagId", bc.copy_number AS "copyNumber",
             bc.acquisition_date AS "acquisitionDate", bc.purchase_price AS "purchasePrice",
             bc.condition, bc.status, bc.created_at AS "createdAt",
             b.id AS "bookId", b.title AS "bookTitle", b.author, b.isbn, b.category,
             br.id AS "branchId", br.name AS "branchName", br.code AS "branchCode",
             rl.floor, rl.rack_number AS "rackNumber", rl.shelf_number AS "shelfNumber"
      FROM book_copies bc
      JOIN books b ON b.id = bc.book_id
      JOIN branches br ON br.id = bc.branch_id
      LEFT JOIN rack_locations rl ON rl.id = bc.rack_location_id
      WHERE bc.tenant_id = $1
    `;
    const params = [tenantId];
    let pCount = 1;

    if (search) {
      pCount++;
      query += ` AND (bc.barcode ILIKE $${pCount} OR b.title ILIKE $${pCount} OR b.isbn ILIKE $${pCount})`;
      params.push(`%${search.trim()}%`);
    }
    if (bookId) {
      pCount++;
      query += ` AND bc.book_id = $${pCount}`;
      params.push(bookId);
    }
    if (effectiveBranchId) {
      pCount++;
      query += ` AND bc.branch_id = $${pCount}`;
      params.push(effectiveBranchId);
    }
    if (status) {
      pCount++;
      query += ` AND bc.status = $${pCount}`;
      params.push(status);
    }
    if (condition) {
      pCount++;
      query += ` AND bc.condition = $${pCount}`;
      params.push(condition);
    }

    query += ` ORDER BY bc.created_at DESC LIMIT $${pCount + 1} OFFSET $${pCount + 2}`;
    params.push(parseInt(limit, 10) || 50, offset);

    const result = await pool.query(query, params);
    return result.rows;
  }

  async getCopyById(id, tenantId) {
    const result = await pool.query(
      `SELECT bc.id, bc.barcode, bc.rfid_tag_id AS "rfidTagId", bc.copy_number AS "copyNumber",
              bc.acquisition_date AS "acquisitionDate", bc.purchase_price AS "purchasePrice",
              bc.condition, bc.status, bc.created_at AS "createdAt",
              b.id AS "bookId", b.title AS "bookTitle", b.author, b.isbn, b.category,
              br.id AS "branchId", br.name AS "branchName", br.code AS "branchCode",
              rl.floor, rl.rack_number AS "rackNumber", rl.shelf_number AS "shelfNumber"
       FROM book_copies bc
       JOIN books b ON b.id = bc.book_id
       JOIN branches br ON br.id = bc.branch_id
       LEFT JOIN rack_locations rl ON rl.id = bc.rack_location_id
       WHERE bc.id = $1 AND bc.tenant_id = $2`,
      [id, tenantId]
    );
    return result.rows[0] || null;
  }

  async createCopy(tenantId, { bookId, branchId, barcode, rfidTagId, condition, status, purchasePrice, rackLocationId }) {
    const result = await pool.query(
      `INSERT INTO book_copies (tenant_id, book_id, branch_id, barcode, rfid_tag_id, condition, status, purchase_price, rack_location_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, barcode, rfid_tag_id AS "rfidTagId", condition, status, purchase_price AS "purchasePrice", created_at AS "createdAt"`,
      [
        tenantId,
        bookId,
        branchId,
        barcode,
        rfidTagId || null,
        condition || 'new',
        status || 'available',
        purchasePrice || 0.00,
        rackLocationId || null
      ]
    );
    return result.rows[0];
  }

  async updateCopy(id, tenantId, { condition, status, branchId, rackLocationId, purchasePrice, barcode }) {
    const result = await pool.query(
      `UPDATE book_copies
       SET condition = COALESCE($1, condition),
           status = COALESCE($2, status),
           branch_id = COALESCE($3, branch_id),
           rack_location_id = COALESCE($4, rack_location_id),
           purchase_price = COALESCE($5, purchase_price),
           barcode = COALESCE($6, barcode)
       WHERE id = $7 AND tenant_id = $8
       RETURNING id, barcode, rfid_tag_id AS "rfidTagId", condition, status, branch_id AS "branchId"`,
      [condition, status, branchId, rackLocationId, purchasePrice, barcode, id, tenantId]
    );
    return result.rows[0] || null;
  }

  async updateCopyStatus(id, tenantId, status, autoCondition) {
    const result = await pool.query(
      `UPDATE book_copies
       SET status = $1, condition = COALESCE($2, condition)
       WHERE id = $3 AND tenant_id = $4
       RETURNING id, barcode, status, condition, branch_id AS "branchId"`,
      [status, autoCondition, id, tenantId]
    );
    return result.rows[0] || null;
  }

  async updateCopyCondition(id, tenantId, condition, autoStatus) {
    const result = await pool.query(
      `UPDATE book_copies
       SET condition = $1, status = COALESCE($2, status)
       WHERE id = $3 AND tenant_id = $4
       RETURNING id, barcode, status, condition, branch_id AS "branchId"`,
      [condition, autoStatus, id, tenantId]
    );
    return result.rows[0] || null;
  }

  async deleteCopy(id, tenantId) {
    const result = await pool.query(
      `DELETE FROM book_copies WHERE id = $1 AND tenant_id = $2 RETURNING id, barcode`,
      [id, tenantId]
    );
    return result.rows[0] || null;
  }

  async getPrintSheetData(tenantId, { copyIds, barcodes }) {
    let query = `
      SELECT bc.id, bc.barcode, b.title, b.author, b.isbn, br.name AS "branchName"
      FROM book_copies bc
      JOIN books b ON b.id = bc.book_id
      LEFT JOIN branches br ON br.id = bc.branch_id
      WHERE bc.tenant_id = $1
    `;
    const params = [tenantId];

    if (copyIds && Array.isArray(copyIds) && copyIds.length > 0) {
      params.push(copyIds);
      query += ` AND bc.id = ANY($2)`;
    } else if (barcodes && Array.isArray(barcodes) && barcodes.length > 0) {
      params.push(barcodes);
      query += ` AND bc.barcode = ANY($2)`;
    } else {
      query += ` LIMIT 100`;
    }

    const result = await pool.query(query, params);
    return result.rows;
  }
}

module.exports = new BookCopiesRepository();
