const pool = require('../../db/pool');

/**
 * Search Repository
 * Single Responsibility: Database queries for full-text search, autocomplete, history, saved searches, and related books.
 */
class SearchRepository {
  async executeAdvancedSearch(tenantId, { whereConditions, queryParams, limitNum, offset, branchId = null }) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bId = isUuid ? branchId : null;
    const bJoinFilter = bId ? `AND bc.branch_id = '${bId}'` : '';
    const sql = `
      SELECT
        b.id, b.isbn, b.title, b.author, b.publisher, b.publish_year AS "publishYear",
        b.category, b.edition, b.language, b.subject, b.description,
        b.is_digital AS "isDigital", b.created_at,
        COUNT(DISTINCT bc.id) FILTER (WHERE bc.status = 'available') AS "availableCopies",
        COUNT(DISTINCT bc.id) AS "totalCopies"
      FROM books b
      LEFT JOIN book_copies bc ON bc.book_id = b.id ${bJoinFilter}
      WHERE ${whereConditions.join(' AND ')}
      GROUP BY b.id
      ORDER BY b.created_at DESC
      LIMIT $${queryParams.length + 1} OFFSET $${queryParams.length + 2}
    `;

    const result = await pool.query(sql, [...queryParams, limitNum, offset]);
    return result.rows;
  }

  async logSearchHistory(tenantId, userId, query) {
    await pool.query(
      'INSERT INTO search_history (tenant_id, user_id, query) VALUES ($1, $2, $3)',
      [tenantId, userId, query]
    ).catch((err) => console.error('Search history log error:', err));
  }

  async getAutocompleteSuggestions(tenantId, term) {
    const result = await pool.query(
      `SELECT DISTINCT title, author, category
       FROM books
       WHERE tenant_id = $1 AND is_active = true
       AND (LOWER(title) LIKE LOWER($2) OR LOWER(author) LIKE LOWER($2) OR LOWER(COALESCE(category, '')) LIKE LOWER($2))
       LIMIT 6`,
      [tenantId, term]
    );
    return result.rows.map((r) => r.title);
  }

  async getUserSearchHistory(tenantId, userId) {
    const result = await pool.query(
      `SELECT id, query, created_at AS "createdAt"
       FROM search_history
       WHERE tenant_id = $1 AND user_id = $2
       ORDER BY created_at DESC LIMIT 10`,
      [tenantId, userId]
    );
    return result.rows;
  }

  async saveSearchQuery(tenantId, userId, name, query) {
    const result = await pool.query(
      `INSERT INTO saved_searches (tenant_id, user_id, name, query)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, query, created_at AS "createdAt"`,
      [tenantId, userId, name, query]
    );
    return result.rows[0];
  }

  async getSavedSearches(tenantId, userId) {
    const result = await pool.query(
      `SELECT id, name, query, created_at AS "createdAt"
       FROM saved_searches
       WHERE tenant_id = $1 AND user_id = $2
       ORDER BY created_at DESC`,
      [tenantId, userId]
    );
    return result.rows;
  }

  async getBaseBookForRelated(tenantId, bookId) {
    const baseRes = await pool.query(
      'SELECT category, author, subject FROM books WHERE id = $1 AND tenant_id = $2',
      [bookId, tenantId]
    );
    return baseRes.rows[0] || null;
  }

  async getRelatedBooks(tenantId, bookId, category, author, subject) {
    const relatedRes = await pool.query(
      `SELECT id, title, author, category, publisher
       FROM books
       WHERE tenant_id = $1 AND id != $2 AND is_active = true
       AND (
         LOWER(COALESCE(category, '')) = LOWER($3)
         OR LOWER(author) = LOWER($4)
         OR LOWER(COALESCE(subject, '')) = LOWER($5)
       )
       LIMIT 5`,
      [tenantId, bookId, category || '', author || '', subject || '']
    );
    return relatedRes.rows;
  }
}

module.exports = new SearchRepository();
