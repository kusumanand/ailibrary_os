const pool = require('../../db/pool');
const crypto = require('crypto');

/**
 * Digital Repository
 * Single Responsibility: Database queries and session transactions for digital library assets.
 */
class DigitalRepository {
  async recycleExpiredSessions(tenantId) {
    try {
      const expiredRes = await pool.query(
        `UPDATE digital_sessions
         SET status = 'expired'
         WHERE tenant_id = $1 AND status = 'active' AND expires_at < CURRENT_TIMESTAMP
         RETURNING digital_book_id`,
        [tenantId]
      );

      if (expiredRes.rows.length > 0) {
        const bookIds = [...new Set(expiredRes.rows.map(r => r.digital_book_id))];
        for (const bId of bookIds) {
          const activeCountRes = await pool.query(
            `SELECT COUNT(*) AS active_count FROM digital_sessions WHERE digital_book_id = $1 AND tenant_id = $2 AND status = 'active'`,
            [bId, tenantId]
          );
          const activeCount = parseInt(activeCountRes.rows[0].active_count, 10) || 0;
          await pool.query(
            `UPDATE digital_licenses SET active_seats = $1 WHERE digital_book_id = $2 AND tenant_id = $3`,
            [activeCount, bId, tenantId]
          );
        }
      }
    } catch (err) {
      console.error('Session recycle error:', err);
    }
  }

  async getDashboardStats(tenantId) {
    const statsRes = await pool.query(
      `SELECT
         COUNT(DISTINCT db.id) AS "totalDigitalBooks",
         COALESCE(SUM(dl.total_seats), 0) AS "totalSeats",
         COALESCE(SUM(dl.active_seats), 0) AS "activeSeatsInUse",
         (SELECT COUNT(*) FROM digital_sessions ds WHERE ds.tenant_id = $1 AND ds.status = 'active') AS "activeSessions",
         (SELECT COUNT(DISTINCT ds.user_id) FROM digital_sessions ds WHERE ds.tenant_id = $1 AND ds.status = 'active') AS "activeReadersCount"
       FROM digital_books db
       LEFT JOIN digital_licenses dl ON dl.digital_book_id = db.id
       WHERE db.tenant_id = $1`,
      [tenantId]
    );
    return statsRes.rows[0];
  }

  async listLicenses(tenantId) {
    const result = await pool.query(
      `SELECT dl.id, dl.license_code AS "licenseCode", dl.total_seats AS "totalSeats", dl.active_seats AS "activeSeats",
              dl.valid_from AS "validFrom", dl.expires_at AS "expiresAt", dl.status,
              db.id AS "digitalBookId", db.title AS "bookTitle", db.author AS "bookAuthor", db.file_format AS "fileFormat"
       FROM digital_licenses dl
       JOIN digital_books db ON db.id = dl.digital_book_id
       WHERE dl.tenant_id = $1
       ORDER BY dl.created_at DESC`,
      [tenantId]
    );
    return result.rows;
  }

  async createLicense(tenantId, { digitalBookId, totalSeats, expiresAt }) {
    const licenseCode = `LIC-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
    const expDate = expiresAt ? new Date(expiresAt) : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

    const result = await pool.query(
      `INSERT INTO digital_licenses (tenant_id, digital_book_id, license_code, total_seats, active_seats, expires_at, status)
       VALUES ($1, $2, $3, $4, 0, $5, 'active')
       RETURNING id, license_code AS "licenseCode", total_seats AS "totalSeats", active_seats AS "activeSeats", expires_at AS "expiresAt"`,
      [tenantId, digitalBookId, licenseCode, totalSeats, expDate]
    );
    return result.rows[0];
  }

  async listBooks(tenantId, search) {
    let whereClause = `WHERE db.tenant_id = $1`;
    const queryParams = [tenantId];

    if (search) {
      queryParams.push(`%${search}%`);
      whereClause += ` AND (db.title ILIKE $2 OR db.author ILIKE $2 OR db.category ILIKE $2 OR db.isbn ILIKE $2)`;
    }

    const result = await pool.query(
      `SELECT db.id, db.book_id AS "bookId", db.title, db.author, db.isbn, db.category, db.description, db.cover_image_url AS "coverImageUrl",
              db.file_url AS "fileUrl", db.file_format AS "fileFormat", db.file_size_bytes AS "fileSizeBytes",
              db.license_type AS "licenseType", db.max_seats AS "maxSeats", db.lease_hours AS "leaseHours",
              db.allow_download AS "allowDownload", db.allow_print AS "allowPrint", db.allow_copy AS "allowCopy",
              db.watermark_enabled AS "watermarkEnabled", db.watermark_text AS "watermarkText", db.created_at AS "createdAt",
              COALESCE(SUM(dl.total_seats), db.max_seats) AS "totalSeats",
              COALESCE(SUM(dl.active_seats), (SELECT COUNT(*) FROM digital_sessions ds WHERE ds.digital_book_id = db.id AND ds.tenant_id = $1 AND ds.status = 'active')) AS "activeSeats"
       FROM digital_books db
       LEFT JOIN digital_licenses dl ON dl.digital_book_id = db.id AND dl.status = 'active'
       ${whereClause}
       GROUP BY db.id
       ORDER BY db.created_at DESC`,
      queryParams
    );
    return result.rows;
  }

  async createBook(tenantId, data) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const defaultUrl = data.fileUrl || `https://storage.ailibraryos.internal/protected/${crypto.randomBytes(12).toString('hex')}.pdf`;

      const bookRes = await client.query(
        `INSERT INTO digital_books (tenant_id, title, author, isbn, category, description, file_url, file_format, max_seats, lease_hours, allow_download, allow_print, allow_copy)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         RETURNING id, title, author, isbn, category, file_format AS "fileFormat", max_seats AS "maxSeats", lease_hours AS "leaseHours", created_at AS "createdAt"`,
        [tenantId, data.title.trim(), data.author.trim(), data.isbn || null, data.category || 'General', data.description || null, defaultUrl, data.fileFormat || 'pdf', data.maxSeats || 5, data.leaseHours || 24, Boolean(data.allowDownload), Boolean(data.allowPrint), Boolean(data.allowCopy)]
      );
      const digitalBook = bookRes.rows[0];

      const licenseCode = `LIC-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
      await client.query(
        `INSERT INTO digital_licenses (tenant_id, digital_book_id, license_code, total_seats, active_seats, expires_at, status)
         VALUES ($1, $2, $3, $4, 0, CURRENT_TIMESTAMP + INTERVAL '1 year', 'active')`,
        [tenantId, digitalBook.id, licenseCode, digitalBook.maxSeats]
      );

      await client.query('COMMIT');
      return digitalBook;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async createOrReattachSession(tenantId, userId, digitalBookId) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const bookRes = await client.query(
        `SELECT db.id, db.title, db.max_seats AS "maxSeats", db.lease_hours AS "leaseHours"
         FROM digital_books db
         WHERE db.id = $1 AND db.tenant_id = $2`,
        [digitalBookId, tenantId]
      );

      if (bookRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return { notFound: true };
      }

      const book = bookRes.rows[0];

      const existingSessionRes = await client.query(
        `SELECT id, token, current_page AS "currentPage", expires_at AS "expiresAt"
         FROM digital_sessions
         WHERE tenant_id = $1 AND digital_book_id = $2 AND user_id = $3 AND status = 'active' AND expires_at > CURRENT_TIMESTAMP`,
        [tenantId, digitalBookId, userId]
      );

      if (existingSessionRes.rows.length > 0) {
        await client.query('COMMIT');
        return { reattached: true, session: existingSessionRes.rows[0] };
      }

      const activeCountRes = await client.query(
        `SELECT COUNT(*) AS active_count FROM digital_sessions WHERE digital_book_id = $1 AND tenant_id = $2 AND status = 'active'`,
        [digitalBookId, tenantId]
      );
      const activeCount = parseInt(activeCountRes.rows[0].active_count, 10) || 0;

      if (activeCount >= book.maxSeats) {
        await client.query('ROLLBACK');
        return {
          capacityExceeded: true,
          error: `All ${book.maxSeats} digital licenses for "${book.title}" are currently in use. Please try again later.`
        };
      }

      const token = `DRM-${crypto.randomBytes(16).toString('hex')}`;
      const expiresAt = new Date(Date.now() + (book.leaseHours || 24) * 60 * 60 * 1000);

      const sessionRes = await client.query(
        `INSERT INTO digital_sessions (tenant_id, digital_book_id, user_id, token, current_page, status, expires_at)
         VALUES ($1, $2, $3, $4, 1, 'active', $5)
         RETURNING id, token, current_page AS "currentPage", expires_at AS "expiresAt"`,
        [tenantId, digitalBookId, userId, token, expiresAt]
      );

      await client.query(
        `UPDATE digital_licenses SET active_seats = active_seats + 1 WHERE digital_book_id = $1 AND tenant_id = $2 AND status = 'active'`,
        [digitalBookId, tenantId]
      );

      await client.query('COMMIT');
      return { created: true, session: sessionRes.rows[0] };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async updateHeartbeat(sessionId, tenantId, userId, currentPage, readingPercent) {
    const result = await pool.query(
      `UPDATE digital_sessions
       SET current_page = COALESCE($1, current_page), reading_percent = COALESCE($2, reading_percent), last_heartbeat = CURRENT_TIMESTAMP
       WHERE id = $3 AND tenant_id = $4 AND user_id = $5 AND status = 'active'
       RETURNING id, current_page AS "currentPage", reading_percent AS "readingPercent", expires_at AS "expiresAt"`,
      [currentPage || 1, readingPercent || 0, sessionId, tenantId, userId]
    );
    return result.rows[0] || null;
  }

  async endSession(sessionId, tenantId, userId) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const result = await client.query(
        `UPDATE digital_sessions
         SET status = 'ended'
         WHERE id = $1 AND tenant_id = $2 AND user_id = $3 AND status = 'active'
         RETURNING digital_book_id`,
        [sessionId, tenantId, userId]
      );

      if (result.rows.length > 0) {
        const bId = result.rows[0].digital_book_id;
        await client.query(
          `UPDATE digital_licenses SET active_seats = GREATEST(0, active_seats - 1) WHERE digital_book_id = $1 AND tenant_id = $2 AND status = 'active'`,
          [bId, tenantId]
        );
      }

      await client.query('COMMIT');
      return result.rows.length > 0;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async getSessionContent(sessionId, tenantId, userId) {
    const sessionRes = await pool.query(
      `SELECT ds.id, ds.token, ds.current_page AS "currentPage", ds.expires_at AS "expiresAt",
              db.title AS "bookTitle", db.author AS "bookAuthor", db.watermark_enabled AS "watermarkEnabled",
              t.name AS "tenantName", u.email AS "userEmail"
       FROM digital_sessions ds
       JOIN digital_books db ON db.id = ds.digital_book_id
       JOIN tenants t ON t.id = ds.tenant_id
       JOIN users u ON u.id = ds.user_id
       WHERE ds.id = $1 AND ds.tenant_id = $2 AND ds.user_id = $3 AND ds.status = 'active' AND ds.expires_at > CURRENT_TIMESTAMP`,
      [sessionId, tenantId, userId]
    );
    return sessionRes.rows[0] || null;
  }

  async getExportRows(tenantId) {
    const result = await pool.query(
      `SELECT db.id, db.title, db.author, db.isbn, db.category, db.file_format, db.max_seats, db.created_at
       FROM digital_books db
       WHERE db.tenant_id = $1
       ORDER BY db.created_at DESC`,
      [tenantId]
    );
    return result.rows;
  }
}

module.exports = new DigitalRepository();
