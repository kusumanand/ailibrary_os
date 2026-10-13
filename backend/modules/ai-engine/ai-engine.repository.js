const pool = require('../../db/pool');

/**
 * AI Engine Repository
 * Single Responsibility: Database queries for analytics trends, catalog intelligence search, and citation metadata.
 */
class AiEngineRepository {
  async getTrendingCategories(tenantId, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bId = isUuid ? branchId : null;
    const bFilter = bId ? `AND bc.branch_id = '${bId}'` : '';
    const trendingResult = await pool.query(
      `SELECT
         b.category,
         COUNT(cr.id) FILTER (WHERE cr.issued_at >= CURRENT_DATE - INTERVAL '30 days') AS recent_count,
         COUNT(cr.id) FILTER (WHERE cr.issued_at >= CURRENT_DATE - INTERVAL '60 days' AND cr.issued_at < CURRENT_DATE - INTERVAL '30 days') AS prior_count
       FROM books b
       LEFT JOIN book_copies bc ON bc.book_id = b.id ${bFilter}
       LEFT JOIN circulation_records cr ON cr.copy_id = bc.id
       WHERE b.tenant_id = $1 AND b.category IS NOT NULL
       GROUP BY b.category
       ORDER BY recent_count DESC
       LIMIT 5`,
      [tenantId]
    );
    return trendingResult.rows;
  }

  async getDeadStock(tenantId, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bId = isUuid ? branchId : null;
    const bFilter = bId ? `AND bc.branch_id = '${bId}'` : '';
    const deadStockResult = await pool.query(
      `SELECT
         b.id, b.title, COUNT(DISTINCT bc.id) AS copies, MAX(cr.issued_at) AS last_borrowed
       FROM books b
       JOIN book_copies bc ON bc.book_id = b.id ${bFilter}
       LEFT JOIN circulation_records cr ON cr.copy_id = bc.id
       WHERE b.tenant_id = $1
       GROUP BY b.id, b.title
       HAVING MAX(cr.issued_at) IS NULL OR MAX(cr.issued_at) < CURRENT_DATE - INTERVAL '14 days'
       ORDER BY last_borrowed ASC NULLS FIRST
       LIMIT 5`,
      [tenantId]
    );
    return deadStockResult.rows;
  }

  async getRecommendations(tenantId, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bId = isUuid ? branchId : null;
    const bFilter = bId ? `AND (b.is_digital = true OR EXISTS (SELECT 1 FROM book_copies bc WHERE bc.book_id = b.id AND bc.branch_id = '${bId}'))` : '';
    const result = await pool.query(
      `SELECT b.id, b.title, b.author, b.category, b.publisher, b.resource_type AS "resourceType", b.doi, b.call_number AS "callNumber"
       FROM books b
       WHERE b.tenant_id = $1 AND b.is_active = true ${bFilter}
       ORDER BY b.created_at DESC
       LIMIT 6`,
      [tenantId]
    );
    return result.rows;
  }

  async searchCatalogForChat(tenantId, prompt, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bId = isUuid ? branchId : null;
    const bFilter = bId ? `AND (b.is_digital = true OR EXISTS (SELECT 1 FROM book_copies bc WHERE bc.book_id = b.id AND bc.branch_id = '${bId}'))` : '';
    const booksResult = await pool.query(
      `SELECT b.id, b.title, b.author, b.category, b.description, b.publisher, b.publish_year AS "publishYear", b.resource_type AS "resourceType"
       FROM books b
       WHERE b.tenant_id = $1 AND b.is_active = true ${bFilter}
       AND (
         LOWER(b.title) LIKE LOWER($2) OR
         LOWER(b.author) LIKE LOWER($2) OR
         LOWER(COALESCE(b.category, '')) LIKE LOWER($2) OR
         LOWER(COALESCE(b.description, '')) LIKE LOWER($2)
       )
       LIMIT 5`,
      [tenantId, `%${prompt}%`]
    );

    if (booksResult.rows.length > 0) {
      return booksResult.rows;
    }

    const fallback = await pool.query(
      `SELECT b.id, b.title, b.author, b.category, b.description, b.publisher, b.publish_year AS "publishYear", b.resource_type AS "resourceType"
       FROM books b
       WHERE b.tenant_id = $1 AND b.is_active = true ${bFilter}
       ORDER BY b.created_at DESC LIMIT 3`,
      [tenantId]
    );
    return fallback.rows;
  }

  async getBookTitle(tenantId, bookId) {
    const bRes = await pool.query('SELECT title, author, category FROM books WHERE id = $1 AND tenant_id = $2', [bookId, tenantId]);
    return bRes.rows[0]?.title || null;
  }

  async getBookForCitation(tenantId, bookId) {
    const bRes = await pool.query(
      `SELECT title, author, publisher, publish_year AS "publishYear", isbn, doi, edition, language, category
       FROM books WHERE id = $1 AND tenant_id = $2`,
      [bookId, tenantId]
    );
    return bRes.rows[0] || null;
  }
}

module.exports = new AiEngineRepository();
