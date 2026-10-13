const pool = require('../../db/pool');
const crypto = require('crypto');

/**
 * Digital Repository
 * Single Responsibility: Database queries and session transactions for digital library assets with strict tenant & device isolation.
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
         (SELECT COUNT(*) FROM digital_sessions ds WHERE ds.tenant_id = $1 AND ds.status = 'active' AND ds.expires_at > CURRENT_TIMESTAMP) AS "activeSessions",
         (SELECT COUNT(DISTINCT ds.user_id) FROM digital_sessions ds WHERE ds.tenant_id = $1 AND ds.status = 'active' AND ds.expires_at > CURRENT_TIMESTAMP) AS "activeReadersCount"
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
              db.max_devices_per_user AS "maxDevicesPerUser",
              db.watermark_enabled AS "watermarkEnabled", db.watermark_text AS "watermarkText", db.created_at AS "createdAt",
              COALESCE(SUM(dl.total_seats), db.max_seats) AS "totalSeats",
              COALESCE(SUM(dl.active_seats), (SELECT COUNT(*) FROM digital_sessions ds WHERE ds.digital_book_id = db.id AND ds.tenant_id = $1 AND ds.status = 'active' AND ds.expires_at > CURRENT_TIMESTAMP)) AS "activeSeats"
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
      const defaultUrl = data.fileUrl || `https://storage.libraricore.internal/protected/${crypto.randomBytes(12).toString('hex')}.pdf`;

      const bookRes = await client.query(
        `INSERT INTO digital_books (tenant_id, title, author, isbn, category, description, file_url, file_format, max_seats, lease_hours, allow_download, allow_print, allow_copy, max_devices_per_user)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
         RETURNING id, title, author, isbn, category, file_format AS "fileFormat", max_seats AS "maxSeats", lease_hours AS "leaseHours", allow_download AS "allowDownload", allow_print AS "allowPrint", allow_copy AS "allowCopy", created_at AS "createdAt"`,
        [tenantId, data.title.trim(), data.author.trim(), data.isbn || null, data.category || 'General', data.description || null, defaultUrl, data.fileFormat || 'pdf', data.maxSeats || 5, data.leaseHours || 24, Boolean(data.allowDownload), Boolean(data.allowPrint), Boolean(data.allowCopy), data.maxDevicesPerUser || 3]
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

  async updateBook(tenantId, bookId, data) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await client.query(
        `UPDATE digital_books
         SET title = COALESCE($1, title),
             author = COALESCE($2, author),
             isbn = COALESCE($3, isbn),
             category = COALESCE($4, category),
             description = COALESCE($5, description),
             file_url = COALESCE($6, file_url),
             file_format = COALESCE($7, file_format),
             max_seats = COALESCE($8, max_seats),
             lease_hours = COALESCE($9, lease_hours),
             allow_download = COALESCE($10, allow_download),
             allow_print = COALESCE($11, allow_print),
             allow_copy = COALESCE($12, allow_copy),
             max_devices_per_user = COALESCE($13, max_devices_per_user)
         WHERE id = $14 AND tenant_id = $15
         RETURNING id, title, author, isbn, category, description, file_url AS "fileUrl", file_format AS "fileFormat", max_seats AS "maxSeats", lease_hours AS "leaseHours", allow_download AS "allowDownload", allow_print AS "allowPrint", allow_copy AS "allowCopy", max_devices_per_user AS "maxDevicesPerUser", created_at AS "createdAt"`,
        [
          data.title !== undefined ? data.title.trim() : null,
          data.author !== undefined ? data.author.trim() : null,
          data.isbn !== undefined ? data.isbn : null,
          data.category !== undefined ? data.category : null,
          data.description !== undefined ? data.description : null,
          data.fileUrl !== undefined ? data.fileUrl : null,
          data.fileFormat !== undefined ? data.fileFormat : null,
          data.maxSeats !== undefined ? parseInt(data.maxSeats, 10) : null,
          data.leaseHours !== undefined ? parseInt(data.leaseHours, 10) : null,
          data.allowDownload !== undefined ? Boolean(data.allowDownload) : null,
          data.allowPrint !== undefined ? Boolean(data.allowPrint) : null,
          data.allowCopy !== undefined ? Boolean(data.allowCopy) : null,
          data.maxDevicesPerUser !== undefined ? parseInt(data.maxDevicesPerUser, 10) : null,
          bookId,
          tenantId
        ]
      );

      if (result.rows.length === 0) {
        await client.query('ROLLBACK');
        return null;
      }

      const updated = result.rows[0];

      if (data.maxSeats !== undefined) {
        await client.query(
          `UPDATE digital_licenses
           SET total_seats = $1
           WHERE digital_book_id = $2 AND tenant_id = $3`,
          [updated.maxSeats, bookId, tenantId]
        );
      }

      await client.query('COMMIT');
      return updated;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async deleteBook(tenantId, bookId) {
    const result = await pool.query(
      `DELETE FROM digital_books WHERE id = $1 AND tenant_id = $2 RETURNING id, title`,
      [bookId, tenantId]
    );
    return result.rows[0] || null;
  }

  async createOrReattachSession(tenantId, userId, digitalBookId, clientDeviceId = 'default_device', clientDeviceName = 'Web Browser') {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const bookRes = await client.query(
        `SELECT db.id, db.title, db.author, db.max_seats AS "maxSeats", db.lease_hours AS "leaseHours",
                db.allow_download AS "allowDownload", db.allow_print AS "allowPrint", db.allow_copy AS "allowCopy",
                db.max_devices_per_user AS "maxDevicesPerUser",
                db.watermark_enabled AS "watermarkEnabled", db.watermark_text AS "watermarkText", db.file_format AS "fileFormat"
         FROM digital_books db
         WHERE db.id = $1 AND db.tenant_id = $2`,
        [digitalBookId, tenantId]
      );

      if (bookRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return { notFound: true };
      }

      const book = bookRes.rows[0];
      const maxDevices = book.maxDevicesPerUser || 3;

      // 1. Device Limits Verification
      const existingDeviceRes = await client.query(
        `SELECT id, status FROM digital_user_devices WHERE tenant_id = $1 AND user_id = $2 AND device_id = $3`,
        [tenantId, userId, clientDeviceId]
      );

      if (existingDeviceRes.rows.length === 0) {
        const activeDevicesCountRes = await client.query(
          `SELECT COUNT(*) AS device_count FROM digital_user_devices WHERE tenant_id = $1 AND user_id = $2 AND status = 'active'`,
          [tenantId, userId]
        );
        const deviceCount = parseInt(activeDevicesCountRes.rows[0].device_count, 10) || 0;

        if (deviceCount >= maxDevices) {
          await client.query('ROLLBACK');
          return {
            deviceLimitExceeded: true,
            error: `Device limit reached. You have ${deviceCount} active devices (maximum ${maxDevices}). Please revoke an existing device from your account settings to register this device.`
          };
        }

        // Register new device
        await client.query(
          `INSERT INTO digital_user_devices (tenant_id, user_id, device_id, device_name, status, last_active)
           VALUES ($1, $2, $3, $4, 'active', CURRENT_TIMESTAMP)`,
          [tenantId, userId, clientDeviceId, clientDeviceName]
        );
      } else if (existingDeviceRes.rows[0].status === 'revoked' || existingDeviceRes.rows[0].status === 'blocked') {
        await client.query('ROLLBACK');
        return {
          deviceBlocked: true,
          error: 'This device has been revoked or blocked by security policy. Contact your library administrator.'
        };
      } else {
        await client.query(
          `UPDATE digital_user_devices SET last_active = CURRENT_TIMESTAMP WHERE tenant_id = $1 AND user_id = $2 AND device_id = $3`,
          [tenantId, userId, clientDeviceId]
        );
      }

      // Fetch saved progress if available
      const progressRes = await client.query(
        `SELECT last_page AS "lastPage", reading_percent AS "readingPercent"
         FROM digital_reading_progress
         WHERE tenant_id = $1 AND digital_book_id = $2 AND user_id = $3`,
        [tenantId, digitalBookId, userId]
      );
      const initialPage = progressRes.rows[0]?.lastPage || 1;
      const initialPercent = progressRes.rows[0]?.readingPercent || 0;

      const existingSessionRes = await client.query(
        `SELECT id, token, current_page AS "currentPage", reading_percent AS "readingPercent", expires_at AS "expiresAt"
         FROM digital_sessions
         WHERE tenant_id = $1 AND digital_book_id = $2 AND user_id = $3 AND status = 'active' AND expires_at > CURRENT_TIMESTAMP`,
        [tenantId, digitalBookId, userId]
      );

      if (existingSessionRes.rows.length > 0) {
        await client.query('COMMIT');
        return { reattached: true, session: { ...existingSessionRes.rows[0], book } };
      }

      const activeCountRes = await client.query(
        `SELECT COUNT(*) AS active_count FROM digital_sessions WHERE digital_book_id = $1 AND tenant_id = $2 AND status = 'active' AND expires_at > CURRENT_TIMESTAMP`,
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
        `INSERT INTO digital_sessions (tenant_id, digital_book_id, user_id, token, current_page, reading_percent, status, expires_at, device_id, device_name)
         VALUES ($1, $2, $3, $4, $5, $6, 'active', $7, $8, $9)
         RETURNING id, token, current_page AS "currentPage", reading_percent AS "readingPercent", expires_at AS "expiresAt"`,
        [tenantId, digitalBookId, userId, token, initialPage, initialPercent, expiresAt, clientDeviceId, clientDeviceName]
      );

      await client.query(
        `UPDATE digital_licenses SET active_seats = active_seats + 1 WHERE digital_book_id = $1 AND tenant_id = $2 AND status = 'active'`,
        [digitalBookId, tenantId]
      );

      // Record initial entry in digital_reading_progress
      await client.query(
        `INSERT INTO digital_reading_progress (tenant_id, user_id, digital_book_id, last_page, reading_percent, last_read_at)
         VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
         ON CONFLICT (tenant_id, user_id, digital_book_id)
         DO UPDATE SET last_read_at = CURRENT_TIMESTAMP`,
        [tenantId, userId, digitalBookId, initialPage, initialPercent]
      );

      await client.query('COMMIT');
      return { created: true, session: { ...sessionRes.rows[0], book } };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async updateHeartbeat(sessionId, tenantId, userId, currentPage, readingPercent) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const result = await client.query(
        `UPDATE digital_sessions
         SET current_page = COALESCE($1, current_page),
             reading_percent = COALESCE($2, reading_percent),
             last_heartbeat = CURRENT_TIMESTAMP
         WHERE id = $3 AND tenant_id = $4 AND user_id = $5 AND status = 'active' AND expires_at > CURRENT_TIMESTAMP
         RETURNING id, digital_book_id AS "digitalBookId", current_page AS "currentPage", reading_percent AS "readingPercent", expires_at AS "expiresAt"`,
        [currentPage || 1, readingPercent || 0, sessionId, tenantId, userId]
      );

      const session = result.rows[0];
      if (session) {
        // Upsert progress
        await client.query(
          `INSERT INTO digital_reading_progress (tenant_id, user_id, digital_book_id, last_page, reading_percent, reading_duration_seconds, last_read_at)
           VALUES ($1, $2, $3, $4, $5, 60, CURRENT_TIMESTAMP)
           ON CONFLICT (tenant_id, user_id, digital_book_id)
           DO UPDATE SET last_page = $4,
                         reading_percent = GREATEST(digital_reading_progress.reading_percent, $5),
                         reading_duration_seconds = digital_reading_progress.reading_duration_seconds + 60,
                         completed = CASE WHEN $5 >= 100 THEN true ELSE digital_reading_progress.completed END,
                         last_read_at = CURRENT_TIMESTAMP`,
          [tenantId, userId, session.digitalBookId, session.currentPage, session.readingPercent]
        );
      }

      await client.query('COMMIT');
      return session || null;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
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

  async revokeSession(sessionId, tenantId) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const result = await client.query(
        `UPDATE digital_sessions
         SET status = 'revoked'
         WHERE id = $1 AND tenant_id = $2 AND status = 'active'
         RETURNING digital_book_id`,
        [sessionId, tenantId]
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

  async listActiveSessionsAdmin(tenantId) {
    await this.recycleExpiredSessions(tenantId);
    const result = await pool.query(
      `SELECT ds.id, ds.token, ds.current_page AS "currentPage", ds.reading_percent AS "readingPercent",
              ds.status, ds.expires_at AS "expiresAt", ds.last_heartbeat AS "lastHeartbeat", ds.created_at AS "createdAt",
              ds.device_id AS "deviceId", ds.device_name AS "deviceName",
              db.id AS "digitalBookId", db.title AS "bookTitle", db.author AS "bookAuthor", db.file_format AS "fileFormat",
              u.id AS "userId", u.full_name AS "userName", u.email AS "userEmail"
       FROM digital_sessions ds
       JOIN digital_books db ON db.id = ds.digital_book_id
       JOIN users u ON u.id = ds.user_id
       WHERE ds.tenant_id = $1 AND ds.status = 'active' AND ds.expires_at > CURRENT_TIMESTAMP
       ORDER BY ds.last_heartbeat DESC`,
      [tenantId]
    );
    return result.rows;
  }

  async getSessionContent(sessionId, tenantId, userId) {
    const sessionRes = await pool.query(
      `SELECT ds.id, ds.token, ds.current_page AS "currentPage", ds.expires_at AS "expiresAt",
              ds.status, ds.device_id AS "deviceId", ds.device_name AS "deviceName",
              db.id AS "digitalBookId", db.title AS "bookTitle", db.author AS "bookAuthor",
              db.watermark_enabled AS "watermarkEnabled", db.allow_download AS "allowDownload",
              db.allow_print AS "allowPrint", db.allow_copy AS "allowCopy", db.file_format AS "fileFormat",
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

  // --- Device Management ---
  async listUserDevices(tenantId, userId) {
    const result = await pool.query(
      `SELECT id, device_id AS "deviceId", device_name AS "deviceName", device_type AS "deviceType",
              status, last_active AS "lastActive", created_at AS "createdAt"
       FROM digital_user_devices
       WHERE tenant_id = $1 AND user_id = $2
       ORDER BY last_active DESC`,
      [tenantId, userId]
    );
    return result.rows;
  }

  async revokeUserDevice(tenantId, userId, deviceId) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const devRes = await client.query(
        `UPDATE digital_user_devices
         SET status = 'revoked'
         WHERE tenant_id = $1 AND user_id = $2 AND device_id = $3
         RETURNING id`,
        [tenantId, userId, deviceId]
      );

      // Invalidate active sessions from that device
      await client.query(
        `UPDATE digital_sessions
         SET status = 'revoked'
         WHERE tenant_id = $1 AND user_id = $2 AND device_id = $3 AND status = 'active'`,
        [tenantId, userId, deviceId]
      );

      await client.query('COMMIT');
      return devRes.rows.length > 0;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  // --- Reading Progress & My Library ---
  async getMyLibrary(tenantId, userId) {
    const result = await pool.query(
      `SELECT db.id, db.title, db.author, db.category, db.file_format AS "fileFormat", db.cover_image_url AS "coverImageUrl",
              COALESCE(drp.last_page, 1) AS "lastPage",
              COALESCE(drp.total_pages, 320) AS "totalPages",
              COALESCE(drp.reading_percent, 0) AS "readingPercent",
              COALESCE(drp.reading_duration_seconds, 0) AS "readingDurationSeconds",
              COALESCE(drp.completed, false) AS "completed",
              drp.last_read_at AS "lastReadAt",
              (SELECT COUNT(*) FROM digital_reading_bookmarks bm WHERE bm.digital_book_id = db.id AND bm.user_id = $2 AND bm.tenant_id = $1) AS "bookmarksCount",
              (SELECT COUNT(*) FROM digital_notes n WHERE n.digital_book_id = db.id AND n.user_id = $2 AND n.tenant_id = $1) AS "notesCount"
       FROM digital_books db
       JOIN digital_reading_progress drp ON drp.digital_book_id = db.id AND drp.user_id = $2 AND drp.tenant_id = $1
       WHERE db.tenant_id = $1
       ORDER BY drp.last_read_at DESC`,
      [tenantId, userId]
    );
    return result.rows;
  }

  async getBookProgress(tenantId, userId, digitalBookId) {
    const result = await pool.query(
      `SELECT last_page AS "lastPage", total_pages AS "totalPages", reading_percent AS "readingPercent",
              reading_duration_seconds AS "readingDurationSeconds", completed, last_read_at AS "lastReadAt"
       FROM digital_reading_progress
       WHERE tenant_id = $1 AND user_id = $2 AND digital_book_id = $3`,
      [tenantId, userId, digitalBookId]
    );
    return result.rows[0] || { lastPage: 1, totalPages: 320, readingPercent: 0, completed: false };
  }

  async saveProgress(tenantId, userId, digitalBookId, lastPage, readingPercent, durationSeconds = 0) {
    const result = await pool.query(
      `INSERT INTO digital_reading_progress (tenant_id, user_id, digital_book_id, last_page, reading_percent, reading_duration_seconds, completed, last_read_at)
       VALUES ($1, $2, $3, $4, $5, $6, CASE WHEN $5 >= 100 THEN true ELSE false END, CURRENT_TIMESTAMP)
       ON CONFLICT (tenant_id, user_id, digital_book_id)
       DO UPDATE SET last_page = $4,
                     reading_percent = GREATEST(digital_reading_progress.reading_percent, $5),
                     reading_duration_seconds = digital_reading_progress.reading_duration_seconds + $6,
                     completed = CASE WHEN $5 >= 100 THEN true ELSE digital_reading_progress.completed END,
                     last_read_at = CURRENT_TIMESTAMP
       RETURNING last_page AS "lastPage", reading_percent AS "readingPercent", completed, last_read_at AS "lastReadAt"`,
      [tenantId, userId, digitalBookId, lastPage, readingPercent, durationSeconds]
    );
    return result.rows[0];
  }

  // --- Bookmarks CRUD (Strict Tenant & User Isolated) ---
  async listBookmarks(tenantId, userId, digitalBookId) {
    const result = await pool.query(
      `SELECT id, page_number AS "pageNumber", title, note, created_at AS "createdAt"
       FROM digital_reading_bookmarks
       WHERE tenant_id = $1 AND user_id = $2 AND digital_book_id = $3
       ORDER BY page_number ASC`,
      [tenantId, userId, digitalBookId]
    );
    return result.rows;
  }

  async createBookmark(tenantId, userId, digitalBookId, pageNumber, title, note) {
    const result = await pool.query(
      `INSERT INTO digital_reading_bookmarks (tenant_id, user_id, digital_book_id, page_number, title, note)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, page_number AS "pageNumber", title, note, created_at AS "createdAt"`,
      [tenantId, userId, digitalBookId, pageNumber, title || `Page ${pageNumber}`, note || null]
    );
    return result.rows[0];
  }

  async deleteBookmark(tenantId, userId, bookmarkId) {
    const result = await pool.query(
      `DELETE FROM digital_reading_bookmarks
       WHERE id = $1 AND tenant_id = $2 AND user_id = $3
       RETURNING id`,
      [bookmarkId, tenantId, userId]
    );
    return result.rows.length > 0;
  }

  // --- Notes CRUD (Strict Tenant & User Isolated) ---
  async listNotes(tenantId, userId, digitalBookId) {
    const result = await pool.query(
      `SELECT id, page_number AS "pageNumber", note_text AS "noteText", created_at AS "createdAt", updated_at AS "updatedAt"
       FROM digital_notes
       WHERE tenant_id = $1 AND user_id = $2 AND digital_book_id = $3
       ORDER BY page_number ASC, created_at ASC`,
      [tenantId, userId, digitalBookId]
    );
    return result.rows;
  }

  async createNote(tenantId, userId, digitalBookId, pageNumber, noteText) {
    const result = await pool.query(
      `INSERT INTO digital_notes (tenant_id, user_id, digital_book_id, page_number, note_text)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, page_number AS "pageNumber", note_text AS "noteText", created_at AS "createdAt"`,
      [tenantId, userId, digitalBookId, pageNumber, noteText.trim()]
    );
    return result.rows[0];
  }

  async deleteNote(tenantId, userId, noteId) {
    const result = await pool.query(
      `DELETE FROM digital_notes
       WHERE id = $1 AND tenant_id = $2 AND user_id = $3
       RETURNING id`,
      [noteId, tenantId, userId]
    );
    return result.rows.length > 0;
  }

  // --- Highlights CRUD (Strict Tenant & User Isolated) ---
  async listHighlights(tenantId, userId, digitalBookId) {
    const result = await pool.query(
      `SELECT id, page_number AS "pageNumber", highlighted_text AS "highlightedText", color, created_at AS "createdAt"
       FROM digital_highlights
       WHERE tenant_id = $1 AND user_id = $2 AND digital_book_id = $3
       ORDER BY page_number ASC`,
      [tenantId, userId, digitalBookId]
    );
    return result.rows;
  }

  async createHighlight(tenantId, userId, digitalBookId, pageNumber, highlightedText, color = 'yellow') {
    const result = await pool.query(
      `INSERT INTO digital_highlights (tenant_id, user_id, digital_book_id, page_number, highlighted_text, color)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, page_number AS "pageNumber", highlighted_text AS "highlightedText", color, created_at AS "createdAt"`,
      [tenantId, userId, digitalBookId, pageNumber, highlightedText.trim(), color]
    );
    return result.rows[0];
  }

  async deleteHighlight(tenantId, userId, highlightId) {
    const result = await pool.query(
      `DELETE FROM digital_highlights
       WHERE id = $1 AND tenant_id = $2 AND user_id = $3
       RETURNING id`,
      [highlightId, tenantId, userId]
    );
    return result.rows.length > 0;
  }

  // --- Download Security Validation ---
  async getBookDownloadInfo(tenantId, digitalBookId) {
    const result = await pool.query(
      `SELECT id, title, author, file_url AS "fileUrl", file_format AS "fileFormat", allow_download AS "allowDownload"
       FROM digital_books
       WHERE id = $1 AND tenant_id = $2`,
      [digitalBookId, tenantId]
    );
    return result.rows[0] || null;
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
