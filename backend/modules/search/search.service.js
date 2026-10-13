const searchRepository = require('./search.repository');

/**
 * Search Service
 * Single Responsibility: Business logic for discovery queries, query sanitization, search history, and saved searches.
 */
class SearchService {
  async advancedSearch(tenantId, user, params) {
    const { q, resourceType, category, author, subject, branchId, page = 1, limit = 20 } = params;

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    const offset = (pageNum - 1) * limitNum;

    const whereConditions = ['b.tenant_id = $1', 'b.is_active = true'];
    const queryParams = [tenantId];
    let paramIndex = 2;

    if (q && q.trim()) {
      const sanitizedQ = q.trim().replace(/'/g, "''");
      whereConditions.push(`(
        to_tsvector('english', b.title || ' ' || b.author || ' ' || COALESCE(b.category, '') || ' ' || COALESCE(b.description, '')) @@ plainto_tsquery('english', $${paramIndex})
        OR LOWER(b.title) LIKE LOWER($${paramIndex + 1})
        OR LOWER(b.author) LIKE LOWER($${paramIndex + 1})
        OR LOWER(COALESCE(b.isbn, '')) LIKE LOWER($${paramIndex + 1})
        OR LOWER(COALESCE(b.subject, '')) LIKE LOWER($${paramIndex + 1})
      )`);
      queryParams.push(sanitizedQ, `%${sanitizedQ}%`);
      paramIndex += 2;

      const userId = user?.userId || user?.id;
      if (userId) {
        searchRepository.logSearchHistory(tenantId, userId, sanitizedQ);
      }
    }

    if (resourceType) {
      whereConditions.push(`b.resource_type = $${paramIndex}`);
      queryParams.push(resourceType);
      paramIndex++;
    }

    if (category) {
      whereConditions.push(`LOWER(b.category) = LOWER($${paramIndex})`);
      queryParams.push(category);
      paramIndex++;
    }

    if (author) {
      whereConditions.push(`LOWER(b.author) LIKE LOWER($${paramIndex})`);
      queryParams.push(`%${author}%`);
      paramIndex++;
    }

    if (subject) {
      whereConditions.push(`LOWER(COALESCE(b.subject, '')) LIKE LOWER($${paramIndex})`);
      queryParams.push(`%${subject}%`);
      paramIndex++;
    }

    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    if (isUuid) {
      whereConditions.push(`(b.is_digital = true OR EXISTS (SELECT 1 FROM book_copies bc_br WHERE bc_br.book_id = b.id AND bc_br.branch_id = $${paramIndex}))`);
      queryParams.push(branchId);
      paramIndex++;
    }

    const rows = await searchRepository.executeAdvancedSearch(tenantId, {
      whereConditions,
      queryParams,
      limitNum,
      offset,
      branchId: isUuid ? branchId : null
    });

    return {
      results: rows,
      page: pageNum,
      limit: limitNum,
      count: rows.length
    };
  }

  async getAutocomplete(tenantId, q) {
    if (!q || !q.trim()) return [];
    const term = `%${q.trim()}%`;
    return searchRepository.getAutocompleteSuggestions(tenantId, term);
  }

  async getHistory(tenantId, userId) {
    return searchRepository.getUserSearchHistory(tenantId, userId);
  }

  async saveSearch(tenantId, userId, name, query) {
    if (!name || !query) {
      return { error: 'Name and query are required', status: 400 };
    }
    const saved = await searchRepository.saveSearchQuery(tenantId, userId, name, query);
    return { data: saved, status: 201 };
  }

  async getSavedSearches(tenantId, userId) {
    return searchRepository.getSavedSearches(tenantId, userId);
  }

  async getRelatedBooks(tenantId, bookId) {
    const base = await searchRepository.getBaseBookForRelated(tenantId, bookId);
    if (!base) {
      return { error: 'Resource not found', status: 404 };
    }

    const related = await searchRepository.getRelatedBooks(
      tenantId,
      bookId,
      base.category,
      base.author,
      base.subject
    );

    return { related };
  }
}

module.exports = new SearchService();
