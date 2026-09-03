const pool = require('../../db/pool');

/**
 * Community Repository
 * Single Responsibility: Database queries for community resource reviews and librarian inquiries.
 */
class CommunityRepository {
  async getBookReviews(tenantId, bookId) {
    const [result, avgRes] = await Promise.all([
      pool.query(
        `SELECT r.id, r.rating, r.review_text AS "reviewText", r.created_at AS "createdAt",
                u.full_name AS "userName", u.role AS "userRole"
         FROM resource_reviews r
         JOIN users u ON u.id = r.user_id
         WHERE r.tenant_id = $1 AND r.book_id = $2
         ORDER BY r.created_at DESC`,
        [tenantId, bookId]
      ),
      pool.query(
        `SELECT AVG(rating)::numeric(3,1) AS "avgRating", COUNT(id) AS "totalReviews"
         FROM resource_reviews
         WHERE tenant_id = $1 AND book_id = $2`,
        [tenantId, bookId]
      )
    ]);

    return {
      reviews: result.rows,
      stats: avgRes.rows[0]
    };
  }

  async createBookReview(tenantId, userId, { bookId, rating, reviewText }) {
    const result = await pool.query(
      `INSERT INTO resource_reviews (tenant_id, user_id, book_id, rating, review_text)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, rating, review_text AS "reviewText", created_at AS "createdAt"`,
      [tenantId, userId, bookId, rating, reviewText || '']
    );
    return result.rows[0];
  }

  async getInquiries(tenantId, userId, isStaff) {
    let sql = '';
    let params = [];

    if (isStaff) {
      sql = `
        SELECT i.id, i.subject, i.message, i.status, i.response, i.created_at AS "createdAt",
               u.full_name AS "memberName", u.email AS "memberEmail"
        FROM librarian_inquiries i
        JOIN users u ON u.id = i.user_id
        WHERE i.tenant_id = $1
        ORDER BY i.created_at DESC
      `;
      params = [tenantId];
    } else {
      sql = `
        SELECT i.id, i.subject, i.message, i.status, i.response, i.created_at AS "createdAt"
        FROM librarian_inquiries i
        WHERE i.tenant_id = $1 AND i.user_id = $2
        ORDER BY i.created_at DESC
      `;
      params = [tenantId, userId];
    }

    const result = await pool.query(sql, params);
    return result.rows;
  }

  async createInquiry(tenantId, userId, { subject, message }) {
    const result = await pool.query(
      `INSERT INTO librarian_inquiries (tenant_id, user_id, subject, message)
       VALUES ($1, $2, $3, $4)
       RETURNING id, subject, message, status, created_at AS "createdAt"`,
      [tenantId, userId, subject, message]
    );
    return result.rows[0];
  }

  async respondToInquiry(tenantId, id, staffUserId, response, status) {
    const result = await pool.query(
      `UPDATE librarian_inquiries
       SET response = $1, status = $2, assigned_to = $3
       WHERE id = $4 AND tenant_id = $5
       RETURNING id, subject, message, status, response, created_at AS "createdAt"`,
      [response, status, staffUserId, id, tenantId]
    );
    return result.rows[0] || null;
  }
}

module.exports = new CommunityRepository();
