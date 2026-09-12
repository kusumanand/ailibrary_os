const pool = require('../../db/pool');

/**
 * Shelves Repository
 * Single Responsibility: Pure database queries for shelves, occupancy aggregations, and physical copy relocations.
 */
class ShelvesRepository {
  async listShelves(tenantId, filters = {}) {
    const { search, branchId, floor, section, rackNumber, statusFilter } = filters;

    let whereClause = `WHERE s.tenant_id = $1`;
    const queryParams = [tenantId];

    if (search) {
      queryParams.push(`%${search}%`);
      const sIdx = queryParams.length;
      whereClause += ` AND (s.name ILIKE $${sIdx} OR s.code ILIKE $${sIdx} OR s.floor ILIKE $${sIdx} OR s.section ILIKE $${sIdx} OR s.rack_number ILIKE $${sIdx})`;
    }

    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bId = isUuid ? branchId : null;

    if (bId) {
      queryParams.push(bId);
      whereClause += ` AND s.branch_id = $${queryParams.length}`;
    }

    if (floor) {
      queryParams.push(floor);
      whereClause += ` AND s.floor = $${queryParams.length}`;
    }

    if (section) {
      queryParams.push(section);
      whereClause += ` AND s.section = $${queryParams.length}`;
    }

    if (rackNumber) {
      queryParams.push(rackNumber);
      whereClause += ` AND s.rack_number = $${queryParams.length}`;
    }

    if (statusFilter) {
      queryParams.push(statusFilter);
      whereClause += ` AND s.status = $${queryParams.length}`;
    }

    const result = await pool.query(
      `SELECT
         s.id, s.name, s.code, s.floor, s.section, s.rack_number AS "rackNumber",
         s.capacity, s.status, s.description, s.created_at AS "createdAt",
         br.id AS "branchId", br.name AS "branchName", br.code AS "branchCode",
         (SELECT COUNT(*) FROM book_copies bc WHERE bc.shelf_id = s.id AND bc.tenant_id = $1) AS "occupiedCopies",
         GREATEST(s.capacity - (SELECT COUNT(*) FROM book_copies bc WHERE bc.shelf_id = s.id AND bc.tenant_id = $1), 0) AS "availableSpace"
       FROM shelves s
       JOIN branches br ON br.id = s.branch_id
       ${whereClause}
       ORDER BY s.created_at DESC`,
      queryParams
    );

    return result.rows;
  }

  async getBranchesForHierarchy(tenantId) {
    const result = await pool.query(
      `SELECT id, name, code FROM branches WHERE tenant_id = $1 AND is_active = true ORDER BY name ASC`,
      [tenantId]
    );
    return result.rows;
  }

  async getShelvesForHierarchy(tenantId, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bFilter = isUuid ? `AND s.branch_id = '${branchId}'` : '';
    const result = await pool.query(
      `SELECT s.id, s.branch_id AS "branchId", s.floor, s.section, s.rack_number AS "rackNumber",
              s.name, s.code, s.capacity, s.status,
              (SELECT COUNT(*) FROM book_copies bc WHERE bc.shelf_id = s.id AND bc.tenant_id = $1) AS "occupied"
       FROM shelves s
       WHERE s.tenant_id = $1 AND s.status != 'inactive' ${bFilter}
       ORDER BY s.floor, s.section, s.rack_number, s.name ASC`,
      [tenantId]
    );
    return result.rows;
  }

  async checkShelfCodeExists(tenantId, code, excludeId = null) {
    let query = 'SELECT id FROM shelves WHERE tenant_id = $1 AND code = $2';
    const params = [tenantId, code.trim()];

    if (excludeId) {
      query += ' AND id != $3';
      params.push(excludeId);
    }

    const result = await pool.query(query, params);
    return result.rows.length > 0;
  }

  async verifyBranchExists(tenantId, branchId) {
    const result = await pool.query('SELECT id FROM branches WHERE id = $1 AND tenant_id = $2', [branchId, tenantId]);
    return result.rows.length > 0;
  }

  async insertShelf(tenantId, data) {
    const { branchId, floor, section, rackNumber, name, code, capacity, status, description } = data;
    const result = await pool.query(
      `INSERT INTO shelves (tenant_id, branch_id, floor, section, rack_number, name, code, capacity, status, description)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id, branch_id AS "branchId", floor, section, rack_number AS "rackNumber", name, code, capacity, status, description, created_at AS "createdAt"`,
      [
        tenantId,
        branchId,
        floor.trim(),
        section.trim(),
        rackNumber.trim(),
        name.trim(),
        code.trim(),
        capacity,
        status,
        description || null
      ]
    );
    return result.rows[0];
  }

  async getShelfById(tenantId, shelfId) {
    const result = await pool.query(
      `SELECT s.id, s.name, s.code, s.floor, s.section, s.rack_number AS "rackNumber",
              s.capacity, s.status, s.description, s.created_at AS "createdAt",
              br.id AS "branchId", br.name AS "branchName", br.code AS "branchCode"
       FROM shelves s
       JOIN branches br ON br.id = s.branch_id
       WHERE s.id = $1 AND s.tenant_id = $2`,
      [shelfId, tenantId]
    );
    return result.rows[0] || null;
  }

  async getShelfCopies(tenantId, shelfId) {
    const result = await pool.query(
      `SELECT bc.id AS "copyId", bc.barcode, bc.rfid_tag_id AS "rfidTag", bc.condition, bc.status,
              bc.copy_number AS "copyNumber", b.id AS "bookId", b.isbn, b.title AS "bookTitle", b.author AS "bookAuthor"
       FROM book_copies bc
       JOIN books b ON b.id = bc.book_id
       WHERE bc.shelf_id = $1 AND bc.tenant_id = $2
       ORDER BY b.title ASC`,
      [shelfId, tenantId]
    );
    return result.rows;
  }

  async updateShelf(tenantId, shelfId, data) {
    const { name, code, capacity, status, description } = data;
    const result = await pool.query(
      `UPDATE shelves
       SET name = COALESCE($1, name),
           code = COALESCE($2, code),
           capacity = COALESCE($3, capacity),
           status = COALESCE($4, status),
           description = COALESCE($5, description)
       WHERE id = $6 AND tenant_id = $7
       RETURNING id, branch_id AS "branchId", floor, section, rack_number AS "rackNumber", name, code, capacity, status, description`,
      [
        name?.trim() || null,
        code?.trim() || null,
        capacity || null,
        status || null,
        description || null,
        shelfId,
        tenantId
      ]
    );
    return result.rows[0] || null;
  }

  async deactivateShelf(tenantId, shelfId) {
    const result = await pool.query(
      `UPDATE shelves SET status = 'inactive' WHERE id = $1 AND tenant_id = $2 RETURNING id`,
      [shelfId, tenantId]
    );
    return result.rows[0] || null;
  }

  async findCopyById(tenantId, copyId, client = pool) {
    const result = await client.query(
      `SELECT id, barcode, book_id, shelf_id, branch_id, status FROM book_copies WHERE id = $1 AND tenant_id = $2`,
      [copyId, tenantId]
    );
    return result.rows[0] || null;
  }

  async findShelfWithOccupancy(tenantId, shelfId, client = pool) {
    const result = await client.query(
      `SELECT s.id, s.branch_id, s.floor, s.section, s.rack_number, s.capacity, s.status, s.name, s.code,
              (SELECT COUNT(*) FROM book_copies bc WHERE bc.shelf_id = s.id AND bc.tenant_id = $1) AS "occupied"
       FROM shelves s WHERE s.id = $2 AND s.tenant_id = $1`,
      [tenantId, shelfId]
    );
    return result.rows[0] || null;
  }

  async updateCopyShelf(tenantId, copyId, targetShelfId, branchId, client = pool) {
    await client.query(
      `UPDATE book_copies
       SET branch_id = $1, shelf_id = $2
       WHERE id = $3 AND tenant_id = $4`,
      [branchId, targetShelfId, copyId, tenantId]
    );
  }
}

module.exports = new ShelvesRepository();
