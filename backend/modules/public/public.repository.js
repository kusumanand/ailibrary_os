const pool = require('../../db/pool');

/**
 * Public Repository
 * Single Responsibility: Database queries for public tenant resources, catalog, and public inquiries.
 */
class PublicRepository {
  async getActiveBranches(tenantId) {
    const result = await pool.query(
      `SELECT id, name, code, address, contact_phone AS "contactPhone" FROM branches WHERE tenant_id = $1 AND is_active = true ORDER BY name ASC`,
      [tenantId]
    );
    return result.rows;
  }

  async getDashboardTelemetry(tenantId) {
    const [bookStats, availStats, eventStats, annStats, branchStats] = await Promise.all([
      pool.query(`SELECT COUNT(*) AS total FROM books WHERE tenant_id = $1 AND is_active = true`, [tenantId]),
      pool.query(
        `SELECT COUNT(DISTINCT b.id) AS available
         FROM books b
         JOIN book_copies bc ON bc.book_id = b.id
         WHERE b.tenant_id = $1 AND bc.status = 'available' AND b.is_active = true`,
        [tenantId]
      ),
      pool.query(`SELECT COUNT(*) AS total FROM events WHERE tenant_id = $1 AND is_public = true`, [tenantId]),
      pool.query(`SELECT COUNT(*) AS total FROM announcements WHERE tenant_id = $1 AND is_public = true`, [tenantId]),
      pool.query(`SELECT COUNT(*) AS total FROM branches WHERE tenant_id = $1 AND is_active = true`, [tenantId])
    ]);

    const newArrivals = await pool.query(
      `SELECT b.id, b.isbn, b.title, b.author, b.publisher, b.publish_year AS "publishYear", b.category, b.cover_image_url, b.description
       FROM books b
       WHERE b.tenant_id = $1 AND b.is_active = true
       ORDER BY b.created_at DESC LIMIT 6`,
      [tenantId]
    );

    const events = await pool.query(
      `SELECT id, title, description, event_date AS "eventDate", event_time AS "eventTime", location, organizer, category
       FROM events WHERE tenant_id = $1 AND is_public = true AND event_date >= CURRENT_DATE
       ORDER BY event_date ASC LIMIT 3`,
      [tenantId]
    );

    const announcements = await pool.query(
      `SELECT id, title, content, category, is_important AS "isImportant", created_at AS "createdAt"
       FROM announcements WHERE tenant_id = $1 AND is_public = true
       ORDER BY is_important DESC, created_at DESC LIMIT 3`,
      [tenantId]
    );

    return {
      stats: {
        totalBooks: parseInt(bookStats.rows[0]?.total || 0, 10),
        availableBooks: parseInt(availStats.rows[0]?.available || 0, 10),
        totalEvents: parseInt(eventStats.rows[0]?.total || 0, 10),
        totalAnnouncements: parseInt(annStats.rows[0]?.total || 0, 10),
        totalBranches: parseInt(branchStats.rows[0]?.total || 0, 10)
      },
      newArrivals: newArrivals.rows,
      upcomingEvents: events.rows,
      announcements: announcements.rows
    };
  }

  async searchBooks(tenantId, { search, category, author, publishYear, availability, sortBy, sortOrder, limit, offset }) {
    let baseQuery = `
      FROM books b
      LEFT JOIN book_copies bc ON bc.book_id = b.id AND bc.tenant_id = b.tenant_id
      WHERE b.tenant_id = $1 AND b.is_active = true
    `;
    const params = [tenantId];

    if (search) {
      params.push(`%${search}%`);
      baseQuery += ` AND (b.title ILIKE $${params.length} OR b.author ILIKE $${params.length} OR b.category ILIKE $${params.length} OR b.isbn ILIKE $${params.length} OR b.publisher ILIKE $${params.length})`;
    }

    if (category && category !== 'All') {
      params.push(category);
      baseQuery += ` AND b.category = $${params.length}`;
    }

    if (author && author !== 'All') {
      params.push(author);
      baseQuery += ` AND b.author = $${params.length}`;
    }

    if (publishYear) {
      params.push(parseInt(publishYear, 10));
      baseQuery += ` AND b.publish_year = $${params.length}`;
    }

    const countSql = `SELECT COUNT(DISTINCT b.id) AS total ${baseQuery}`;
    const countRes = await pool.query(countSql, params);
    const totalRecords = parseInt(countRes.rows[0]?.total || 0, 10);

    let havingClause = '';
    if (availability === 'available') {
      havingClause = ` HAVING COUNT(bc.id) FILTER (WHERE bc.status = 'available') > 0`;
    } else if (availability === 'unavailable') {
      havingClause = ` HAVING COUNT(bc.id) FILTER (WHERE bc.status = 'available') = 0`;
    }

    let sortCol = 'b.title';
    if (sortBy === 'author') sortCol = 'b.author';
    if (sortBy === 'year') sortCol = 'b.publish_year';
    if (sortBy === 'created') sortCol = 'b.created_at';

    const dataSql = `
      SELECT b.id, b.isbn, b.title, b.author, b.publisher, b.publish_year AS "publishYear", b.category, b.description, b.cover_image_url,
             COUNT(bc.id) FILTER (WHERE bc.status = 'available') AS "availableCopies",
             COUNT(bc.id) AS "totalCopies"
      ${baseQuery}
      GROUP BY b.id
      ${havingClause}
      ORDER BY ${sortCol} ${sortOrder}
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;

    const dataRes = await pool.query(dataSql, [...params, limit, offset]);
    return { rows: dataRes.rows, totalRecords };
  }

  async getPopularBooks(tenantId) {
    const result = await pool.query(
      `SELECT b.id, b.isbn, b.title, b.author, b.publisher, b.publish_year AS "publishYear", b.category, b.cover_image_url, b.description,
              COUNT(cr.id) AS "checkoutCount",
              COUNT(bc.id) FILTER (WHERE bc.status = 'available') AS "availableCopies"
       FROM books b
       LEFT JOIN book_copies bc ON bc.book_id = b.id
       LEFT JOIN circulation_records cr ON cr.copy_id = bc.id
       WHERE b.tenant_id = $1 AND b.is_active = true
       GROUP BY b.id
       ORDER BY "checkoutCount" DESC, b.title ASC
       LIMIT 8`,
      [tenantId]
    );
    return result.rows;
  }

  async getNewArrivals(tenantId) {
    const result = await pool.query(
      `SELECT b.id, b.isbn, b.title, b.author, b.publisher, b.publish_year AS "publishYear", b.category, b.cover_image_url, b.description,
              COUNT(bc.id) FILTER (WHERE bc.status = 'available') AS "availableCopies"
       FROM books b
       LEFT JOIN book_copies bc ON bc.book_id = b.id
       WHERE b.tenant_id = $1 AND b.is_active = true
       GROUP BY b.id
       ORDER BY b.created_at DESC
       LIMIT 8`,
      [tenantId]
    );
    return result.rows;
  }

  async getBookById(id, tenantId) {
    const bookRes = await pool.query(
      `SELECT b.id, b.isbn, b.title, b.author, b.publisher, b.publish_year AS "publishYear", b.category, b.description, b.cover_image_url, b.is_digital, b.created_at
       FROM books b
       WHERE b.id = $1 AND b.tenant_id = $2 AND b.is_active = true`,
      [id, tenantId]
    );
    if (bookRes.rows.length === 0) return null;

    const copiesRes = await pool.query(
      `SELECT br.name AS "branchName", bc.status, COUNT(*) AS count
       FROM book_copies bc
       JOIN branches br ON br.id = bc.branch_id
       WHERE bc.book_id = $1 AND bc.tenant_id = $2
       GROUP BY br.name, bc.status`,
      [id, tenantId]
    );

    return {
      ...bookRes.rows[0],
      branchCopies: copiesRes.rows
    };
  }

  async getCategories(tenantId) {
    const result = await pool.query(
      `SELECT category, COUNT(*) AS count
       FROM books
       WHERE tenant_id = $1 AND category IS NOT NULL AND is_active = true
       GROUP BY category
       ORDER BY category ASC`,
      [tenantId]
    );
    return result.rows;
  }

  async getEvents(tenantId) {
    const result = await pool.query(
      `SELECT e.id, e.title, e.description, e.event_date AS "eventDate", e.event_time AS "eventTime", e.location, e.organizer, e.category,
              br.name AS "branchName"
       FROM events e
       LEFT JOIN branches br ON br.id = e.branch_id
       WHERE e.tenant_id = $1 AND e.is_public = true
       ORDER BY e.event_date ASC`,
      [tenantId]
    );
    return result.rows;
  }

  async getAnnouncements(tenantId) {
    const result = await pool.query(
      `SELECT id, title, content, category, is_important AS "isImportant", created_at AS "createdAt"
       FROM announcements
       WHERE tenant_id = $1 AND is_public = true
       ORDER BY is_important DESC, created_at DESC`,
      [tenantId]
    );
    return result.rows;
  }

  async getMembershipPlans(tenantId) {
    const result = await pool.query(
      `SELECT id, name, max_books_allowed AS "maxBooksAllowed", max_borrow_days AS "maxBorrowDays", fine_per_day AS "finePerDay", monthly_fee AS "monthlyFee"
       FROM membership_plans
       WHERE tenant_id = $1
       ORDER BY monthly_fee ASC`,
      [tenantId]
    );
    return result.rows;
  }

  async getFaqs(tenantId) {
    const result = await pool.query(
      `SELECT id, category, question, answer, display_order AS "displayOrder"
       FROM faqs
       WHERE tenant_id = $1 AND is_public = true
       ORDER BY category ASC, display_order ASC`,
      [tenantId]
    );
    return result.rows;
  }

  async createInquiry(tenantId, { name, email, phone, subject, message }) {
    const result = await pool.query(
      `INSERT INTO inquiries (tenant_id, name, email, phone, subject, message)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, created_at AS "createdAt"`,
      [tenantId, name, email, phone, subject, message]
    );
    return result.rows[0];
  }

  async aiAssistantSearchBooks(tenantId, query) {
    const result = await pool.query(
      `SELECT title, author, category FROM books WHERE tenant_id = $1 AND (title ILIKE $2 OR author ILIKE $2 OR category ILIKE $2) LIMIT 3`,
      [tenantId, `%${query}%`]
    );
    return result.rows;
  }

  async searchAiCatalog(tenantId, cleanSearch) {
    let sql = `
      SELECT b.id, b.isbn, b.title, b.author, b.publisher, b.publish_year AS "publishYear", b.category, b.description, b.cover_image_url,
             COUNT(bc.id) FILTER (WHERE bc.status = 'available') AS "availableCopies"
      FROM books b
      LEFT JOIN book_copies bc ON bc.book_id = b.id AND bc.tenant_id = b.tenant_id
      WHERE b.tenant_id = $1 AND b.is_active = true
    `;
    const params = [tenantId];

    if (cleanSearch) {
      params.push(`%${cleanSearch}%`);
      sql += ` AND (b.title ILIKE $${params.length} OR b.author ILIKE $${params.length} OR b.description ILIKE $${params.length} OR b.category ILIKE $${params.length})`;
    }

    sql += ` GROUP BY b.id ORDER BY b.title ASC LIMIT 12`;
    const searchResult = await pool.query(sql, params);
    return searchResult.rows;
  }
}

module.exports = new PublicRepository();
