const pool = require('../../db/pool');
const { getDateRangeSql } = require('./analytics.helpers');

/**
 * Analytics Repository
 * Single Responsibility: Database queries and telemetry aggregations for analytics domain.
 */
class AnalyticsRepository {
  async getOverviewData(tenantId, branchId, dateRange, startDate = null) {
    const startDateSql = getDateRangeSql(dateRange, startDate);
    let branchWhere = '';
    const queryParams = [tenantId];
    if (branchId) {
      queryParams.push(branchId);
      branchWhere = ` AND branch_id = $2`;
    }

    const circKpiRes = await pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE issued_at >= ${startDateSql}) AS "issuesCount",
         COUNT(*) FILTER (WHERE returned_at >= ${startDateSql}) AS "returnsCount",
         COUNT(*) FILTER (WHERE status = 'issued' AND due_date < CURRENT_DATE) AS "overduesCount"
       FROM circulation_records
       WHERE tenant_id = $1 ${branchWhere}`,
      queryParams
    );

    const invRes = await pool.query(
      `SELECT
         (SELECT COUNT(*) FROM books WHERE tenant_id = $1 AND is_active = true ${branchId ? `AND EXISTS (SELECT 1 FROM book_copies bc_t WHERE bc_t.book_id = books.id AND bc_t.branch_id = $2)` : ''}) AS "totalBooks",
         COUNT(*) AS "totalCopies",
         COUNT(*) FILTER (WHERE status = 'available') AS "availableCopies",
         COUNT(*) FILTER (WHERE status = 'issued') AS "issuedCopies",
         COUNT(*) FILTER (WHERE status = 'reserved') AS "reservedCopies",
         COUNT(*) FILTER (WHERE status = 'in_transit') AS "inTransitCopies",
         COUNT(*) FILTER (WHERE status = 'lost' OR condition = 'lost') AS "lostCopies",
         COUNT(*) FILTER (WHERE status = 'damaged' OR condition = 'damaged') AS "damagedCopies"
       FROM book_copies
       WHERE tenant_id = $1 ${branchWhere}`,
      queryParams
    );

    const memberRes = await pool.query(
      `SELECT
         COUNT(*) AS "totalMembers",
         COUNT(*) FILTER (WHERE is_active = true) AS "activeMembers"
       FROM users
       WHERE tenant_id = $1 AND role = 'member' ${branchId ? ' AND branch_id = $2' : ''}`,
      queryParams
    );

    const fineRes = await pool.query(
      `SELECT
         COALESCE(SUM(fine_amount), 0) AS "finesGenerated",
         COALESCE(SUM(fine_paid), 0) AS "finesCollected",
         COALESCE(SUM(fine_amount - fine_paid), 0) AS "outstandingFines"
       FROM circulation_records
       WHERE tenant_id = $1 ${branchWhere}`,
      queryParams
    );

    const weeklyRes = await pool.query(
      `SELECT
         to_char(d.day, 'Dy') AS day,
         COALESCE(iss.count, 0) AS issues,
         COALESCE(ret.count, 0) AS returns
       FROM generate_series(CURRENT_DATE - INTERVAL '6 days', CURRENT_DATE, INTERVAL '1 day') AS d(day)
       LEFT JOIN (
         SELECT issued_at::date AS day, COUNT(*) AS count
         FROM circulation_records
         WHERE tenant_id = $1 ${branchWhere} AND issued_at::date >= CURRENT_DATE - INTERVAL '6 days'
         GROUP BY issued_at::date
       ) iss ON iss.day = d.day
       LEFT JOIN (
         SELECT returned_at::date AS day, COUNT(*) AS count
         FROM circulation_records
         WHERE tenant_id = $1 ${branchWhere} AND returned_at::date >= CURRENT_DATE - INTERVAL '6 days'
         GROUP BY returned_at::date
       ) ret ON ret.day = d.day
       ORDER BY d.day ASC`,
      queryParams
    );

    const branchRes = await pool.query(
      `SELECT
         b.id, b.name AS branch,
         COUNT(cr.id) AS "borrowCount",
         COUNT(DISTINCT cr.member_id) AS "activeMembers"
       FROM branches b
       LEFT JOIN circulation_records cr ON cr.branch_id = b.id AND cr.tenant_id = $1
       WHERE b.tenant_id = $1 AND b.is_active = true
       GROUP BY b.id, b.name
       ORDER BY "borrowCount" DESC`,
      [tenantId]
    );

    return {
      circKpi: circKpiRes.rows[0],
      inv: invRes.rows[0],
      member: memberRes.rows[0],
      fine: fineRes.rows[0],
      weeklyRows: weeklyRes.rows,
      branchRows: branchRes.rows
    };
  }

  async getCirculationReport(tenantId, branchId, dateRange, startDate = null) {
    const startDateSql = getDateRangeSql(dateRange, startDate);
    let branchWhere = '';
    const queryParams = [tenantId];
    if (branchId) {
      queryParams.push(branchId);
      branchWhere = ' AND cr.branch_id = $2';
    }

    const ledgerRes = await pool.query(
      `SELECT cr.id, b.title, b.isbn, u.full_name AS "memberName", u.email AS "memberEmail",
              br.name AS "branchName", cr.issued_at AS "issuedAt", cr.due_date AS "dueDate",
              cr.returned_at AS "returnedAt", cr.status, cr.fine_amount AS "fineAmount"
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       JOIN users u ON u.id = cr.member_id
       LEFT JOIN branches br ON br.id = cr.branch_id
       WHERE cr.tenant_id = $1 ${branchWhere} AND cr.issued_at >= ${startDateSql}
       ORDER BY cr.issued_at DESC LIMIT 100`,
      queryParams
    );
    return ledgerRes.rows;
  }

  async getInventoryReport(tenantId, branchId = null) {
    let branchWhere = '';
    let shelfWhere = '';
    const queryParams = [tenantId];
    if (branchId) {
      queryParams.push(branchId);
      branchWhere = ' AND branch_id = $2';
      shelfWhere = ' AND s.branch_id = $2';
    }

    const summaryRes = await pool.query(
      `SELECT
         COUNT(*) AS "totalCopies",
         COUNT(*) FILTER (WHERE status = 'available') AS "available",
         COUNT(*) FILTER (WHERE status = 'issued') AS "issued",
         COUNT(*) FILTER (WHERE status = 'reserved') AS "reserved",
         COUNT(*) FILTER (WHERE status = 'in_transit') AS "inTransit",
         COUNT(*) FILTER (WHERE status = 'lost' OR condition = 'lost') AS "lost",
         COUNT(*) FILTER (WHERE status = 'damaged' OR condition = 'damaged') AS "damaged"
       FROM book_copies
       WHERE tenant_id = $1 ${branchWhere}`,
      queryParams
    );

    const shelfRes = await pool.query(
      `SELECT s.id, s.name AS "shelfName", s.code AS "shelfCode",
              br.name AS "branchName", s.capacity,
              (SELECT COUNT(*) FROM book_copies bc WHERE bc.shelf_id = s.id AND bc.tenant_id = $1) AS "currentBooks",
              (s.capacity - (SELECT COUNT(*) FROM book_copies bc WHERE bc.shelf_id = s.id AND bc.tenant_id = $1)) AS "availableSpace"
       FROM shelves s
       LEFT JOIN branches br ON br.id = s.branch_id
       WHERE s.tenant_id = $1 ${shelfWhere}
       ORDER BY s.name ASC`,
      queryParams
    );

    return {
      summary: summaryRes.rows[0],
      shelves: shelfRes.rows
    };
  }

  async getBooksCatalogReport(tenantId) {
    const popularRes = await pool.query(
      `SELECT b.id, b.title, b.author, b.category,
              COUNT(DISTINCT cr.id) AS "issuesCount",
              COUNT(DISTINCT res.id) AS "reservationsCount",
              COUNT(DISTINCT ce.id) AS "renewalsCount",
              ((COUNT(DISTINCT cr.id) * 5) + (COUNT(DISTINCT res.id) * 10) + (COUNT(DISTINCT ce.id) * 3)) AS "popularityScore",
              (SELECT COUNT(*) FROM book_copies bc WHERE bc.book_id = b.id AND bc.tenant_id = $1 AND bc.status = 'available') AS "availableCopies"
       FROM books b
       LEFT JOIN book_copies bc ON bc.book_id = b.id
       LEFT JOIN circulation_records cr ON cr.copy_id = bc.id
       LEFT JOIN circulation_events ce ON ce.circulation_id = cr.id AND ce.event_type = 'renew'
       LEFT JOIN reservations res ON res.book_id = b.id AND res.status IN ('pending', 'notified')
       WHERE b.tenant_id = $1 AND b.is_active = true
       GROUP BY b.id, b.title, b.author, b.category
       ORDER BY "popularityScore" DESC LIMIT 15`,
      [tenantId]
    );

    const deadStockRes = await pool.query(
      `SELECT b.id, b.title, b.author, b.category, b.created_at AS "addedAt", MAX(cr.issued_at) AS "lastBorrowedAt"
       FROM books b
       LEFT JOIN book_copies bc ON bc.book_id = b.id
       LEFT JOIN circulation_records cr ON cr.copy_id = bc.id
       WHERE b.tenant_id = $1 AND b.is_active = true
       GROUP BY b.id, b.title, b.author, b.category, b.created_at
       HAVING MAX(cr.issued_at) IS NULL OR MAX(cr.issued_at) < CURRENT_DATE - INTERVAL '90 days'
       ORDER BY "lastBorrowedAt" ASC NULLS FIRST LIMIT 20`,
      [tenantId]
    );

    return {
      popularBooks: popularRes.rows,
      deadStockBooks: deadStockRes.rows
    };
  }

  async getMembersReport(tenantId) {
    const membersRes = await pool.query(
      `SELECT u.id, u.full_name AS "name", u.email, u.created_at AS "registeredAt",
              COUNT(cr.id) AS "totalBorrows",
              MAX(cr.issued_at) AS "lastActivityAt",
              COALESCE(SUM(cr.fine_amount - cr.fine_paid), 0) AS "outstandingFines"
       FROM users u
       LEFT JOIN circulation_records cr ON cr.member_id = u.id
       WHERE u.tenant_id = $1 AND u.role = 'member' AND u.is_active = true
       GROUP BY u.id, u.full_name, u.email, u.created_at
       ORDER BY "totalBorrows" DESC LIMIT 25`,
      [tenantId]
    );
    return membersRes.rows;
  }

  async getStaffReport(tenantId) {
    const staffRes = await pool.query(
      `SELECT u.id, u.full_name AS "name", u.email, u.role, br.name AS "branchName",
              COUNT(ce.id) AS "issuesProcessed"
       FROM users u
       LEFT JOIN branches br ON br.id = u.branch_id
       LEFT JOIN circulation_events ce ON ce.actor_id = u.id AND ce.tenant_id = $1
       WHERE u.tenant_id = $1 AND u.role IN ('tenant_admin', 'librarian', 'assistant_librarian')
       GROUP BY u.id, u.full_name, u.email, u.role, br.name
       ORDER BY "issuesProcessed" DESC`,
      [tenantId]
    );
    return staffRes.rows;
  }

  async getBranchComparisonReport(tenantId) {
    const branchRes = await pool.query(
      `SELECT b.id, b.name AS "branchName", b.code AS "branchCode",
              (SELECT COUNT(*) FROM book_copies bc WHERE bc.branch_id = b.id AND bc.tenant_id = $1) AS "totalCopies",
              (SELECT COUNT(*) FROM users u WHERE u.branch_id = b.id AND u.tenant_id = $1 AND u.role = 'member') AS "membersCount",
              (SELECT COUNT(*) FROM circulation_records cr WHERE cr.branch_id = b.id AND cr.tenant_id = $1) AS "issuesCount",
              (SELECT COALESCE(SUM(cr.fine_paid), 0) FROM circulation_records cr WHERE cr.branch_id = b.id AND cr.tenant_id = $1) AS "finesCollected"
       FROM branches b
       WHERE b.tenant_id = $1 AND b.is_active = true
       ORDER BY b.name ASC`,
      [tenantId]
    );
    return branchRes.rows;
  }

  async getDigitalReport(tenantId) {
    const digRes = await pool.query(
      `SELECT db.id, db.title, db.file_format AS "fileFormat", db.max_seats AS "maxSeats",
              (SELECT COUNT(*) FROM digital_sessions ds WHERE ds.digital_book_id = db.id AND ds.status = 'active') AS "activeSessions"
       FROM digital_books db
       WHERE db.tenant_id = $1`,
      [tenantId]
    );
    return digRes.rows;
  }

  async getKioskReport(tenantId) {
    const kioskRes = await pool.query(
      `SELECT COUNT(*) AS "kioskTransactions"
       FROM circulation_records
       WHERE tenant_id = $1 AND notes LIKE '%Kiosk%'`,
      [tenantId]
    );
    return kioskRes.rows[0];
  }

  async getAuditReport(tenantId) {
    const auditRes = await pool.query(
      `SELECT al.id, al.action, al.resource_type AS "resourceType", al.timestamp AS "createdAt",
              u.full_name AS "actorName", u.email AS "actorEmail"
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.user_id
       WHERE al.tenant_id = $1
       ORDER BY al.timestamp DESC LIMIT 50`,
      [tenantId]
    );
    return auditRes.rows;
  }

  async getSavedReports(tenantId) {
    const savedRes = await pool.query(
      `SELECT id, name, description, data_source AS "dataSource", created_at AS "createdAt"
       FROM saved_reports WHERE tenant_id = $1 ORDER BY created_at DESC`,
      [tenantId]
    );
    return savedRes.rows;
  }

  async createSavedReport(tenantId, userId, { name, description, dataSource, columns, filters }) {
    const insRes = await pool.query(
      `INSERT INTO saved_reports (tenant_id, created_by, name, description, data_source, columns, filters)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [tenantId, userId, name, description || '', dataSource, JSON.stringify(columns || []), JSON.stringify(filters || {})]
    );
    return insRes.rows[0];
  }

  async getScheduledReports(tenantId) {
    const schedRes = await pool.query(
      `SELECT id, report_name AS "reportName", data_source AS "dataSource", frequency, recipients, format, is_active AS "isActive"
       FROM scheduled_reports WHERE tenant_id = $1 ORDER BY created_at DESC`,
      [tenantId]
    );
    return schedRes.rows;
  }

  async createScheduledReport(tenantId, userId, { reportName, dataSource, frequency, recipients, format }) {
    const insRes = await pool.query(
      `INSERT INTO scheduled_reports (tenant_id, created_by, report_name, data_source, frequency, recipients, format)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [tenantId, userId, reportName, dataSource || 'circulation', frequency || 'monthly', recipients, format || 'csv']
    );
    return insRes.rows[0];
  }

  async getExportRows(tenantId) {
    const result = await pool.query(
      `SELECT cr.id, b.title, b.isbn, u.full_name AS member, cr.issued_at, cr.due_date, cr.status, cr.fine_amount
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       JOIN users u ON u.id = cr.member_id
       WHERE cr.tenant_id = $1
       ORDER BY cr.issued_at DESC LIMIT 100`,
      [tenantId]
    );
    return result.rows;
  }
}

module.exports = new AnalyticsRepository();
