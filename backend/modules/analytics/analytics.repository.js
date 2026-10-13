const pool = require('../../db/pool');
const { getDateRangeSql, getDateFilterClause } = require('./analytics.helpers');

/**
 * Analytics Repository
 * Single Responsibility: Database queries and telemetry aggregations for analytics domain.
 */
class AnalyticsRepository {
  async getOverviewData(tenantId, branchId, dateRange = '30days', startDate = null, endDate = null) {
    const issuedDateFilter = getDateFilterClause('issued_at', dateRange, startDate, endDate);
    const returnedDateFilter = getDateFilterClause('returned_at', dateRange, startDate, endDate);
    const resDateFilter = getDateFilterClause('created_at', dateRange, startDate, endDate);

    let branchWhere = '';
    const queryParams = [tenantId];
    if (branchId) {
      queryParams.push(branchId);
      branchWhere = ` AND branch_id = $2`;
    }

    // 1. Circulation KPI Counts
    const circKpiRes = await pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE ${issuedDateFilter}) AS "issuesCount",
         COUNT(*) FILTER (WHERE ${returnedDateFilter}) AS "returnsCount",
         COUNT(*) FILTER (WHERE status = 'issued' AND due_date < CURRENT_DATE) AS "overduesCount",
         COUNT(*) FILTER (WHERE status = 'issued') AS "activeLoansCount",
         COUNT(*) FILTER (WHERE status = 'returned') AS "totalReturnedCount",
         COUNT(*) FILTER (WHERE status = 'lost') AS "lostCirculationCount"
       FROM circulation_records
       WHERE tenant_id = $1 ${branchWhere}`,
      queryParams
    );

    // 2. Inventory & Holdings Counts
    const invRes = await pool.query(
      `SELECT
         (SELECT COUNT(*) FROM books WHERE tenant_id = $1 AND is_active = true ${branchId ? `AND EXISTS (SELECT 1 FROM book_copies bc_t WHERE bc_t.book_id = books.id AND bc_t.branch_id = $2)` : ''}) AS "totalBooks",
         COUNT(*) AS "totalCopies",
         COUNT(*) FILTER (WHERE status = 'available') AS "availableCopies",
         COUNT(*) FILTER (WHERE status = 'issued') AS "issuedCopies",
         COUNT(*) FILTER (WHERE status = 'reserved') AS "reservedCopies",
         COUNT(*) FILTER (WHERE status = 'in_transit' OR status = 'in_repair') AS "inTransitCopies",
         COUNT(*) FILTER (WHERE status = 'lost' OR condition = 'lost') AS "lostCopies",
         COUNT(*) FILTER (WHERE status = 'damaged' OR condition = 'damaged') AS "damagedCopies"
       FROM book_copies
       WHERE tenant_id = $1 ${branchWhere}`,
      queryParams
    );

    // 3. Member Counts
    const memberRes = await pool.query(
      `SELECT
         COUNT(*) AS "totalMembers",
         COUNT(*) FILTER (WHERE is_active = true) AS "activeMembers",
         COUNT(*) FILTER (WHERE is_active = false) AS "inactiveMembers"
       FROM users
       WHERE tenant_id = $1 AND role = 'member' ${branchId ? ' AND branch_id = $2' : ''}`,
      queryParams
    );

    // 4. Financial & Fines
    const fineRes = await pool.query(
      `SELECT
         COALESCE(SUM(fine_amount), 0) AS "finesGenerated",
         COALESCE(SUM(fine_paid), 0) AS "finesCollected",
         COALESCE(SUM(COALESCE(waived_amount, 0)), 0) AS "finesWaived",
         COALESCE(SUM(fine_amount - fine_paid - COALESCE(waived_amount, 0)), 0) AS "outstandingFines",
         COALESCE(SUM(fine_amount) FILTER (WHERE fine_type = 'damaged'), 0) AS "damageCharges",
         COALESCE(SUM(fine_amount) FILTER (WHERE fine_type = 'lost'), 0) AS "lostCharges",
         COALESCE(SUM(fine_amount) FILTER (WHERE fine_type = 'overdue' OR fine_type IS NULL), 0) AS "overdueCharges"
       FROM circulation_records
       WHERE tenant_id = $1 ${branchWhere}`,
      queryParams
    );

    // 5. Reservations Breakdown
    let reservationsRes = { rows: [{ totalReservations: 0, pendingReservations: 0, readyReservations: 0, fulfilledReservations: 0, cancelledReservations: 0 }] };
    try {
      reservationsRes = await pool.query(
        `SELECT
           COUNT(*) AS "totalReservations",
           COUNT(*) FILTER (WHERE status = 'pending') AS "pendingReservations",
           COUNT(*) FILTER (WHERE status = 'ready') AS "readyReservations",
           COUNT(*) FILTER (WHERE status = 'fulfilled') AS "fulfilledReservations",
           COUNT(*) FILTER (WHERE status = 'cancelled') AS "cancelledReservations"
         FROM reservations
         WHERE tenant_id = $1 ${resDateFilter ? `AND ${resDateFilter}` : ''}
         ${branchId ? `AND EXISTS (SELECT 1 FROM book_copies bc WHERE bc.book_id = reservations.book_id AND bc.branch_id = $2)` : ''}`,
        queryParams
      );
    } catch (e) {
      // Table may not have all filter columns in early migration
    }

    // 6. Guest & Visitor Telemetry
    let guestsRes = { rows: [{ totalGuests: 0, activeGuestVisits: 0 }] };
    try {
      guestsRes = await pool.query(
        `SELECT
           (SELECT COUNT(*) FROM guest_visitors WHERE tenant_id = $1 ${branchId ? 'AND branch_id = $2' : ''}) AS "totalGuests",
           (SELECT COUNT(*) FROM guest_visitors WHERE tenant_id = $1 AND status = 'currently_inside' ${branchId ? 'AND branch_id = $2' : ''}) AS "activeGuestVisits"`,
        queryParams
      );
    } catch (e) {
      // Table may not exist in all test environments
    }

    // 7. Category Distribution
    const categoryRes = await pool.query(
      `SELECT
         COALESCE(NULLIF(TRIM(b.category), ''), 'General') AS category,
         COUNT(DISTINCT b.id) AS "booksCount",
         COUNT(bc.id) AS "copiesCount"
       FROM books b
       LEFT JOIN book_copies bc ON bc.book_id = b.id AND bc.tenant_id = $1 ${branchId ? 'AND bc.branch_id = $2' : ''}
       WHERE b.tenant_id = $1 AND b.is_active = true
       GROUP BY COALESCE(NULLIF(TRIM(b.category), ''), 'General')
       ORDER BY "copiesCount" DESC, "booksCount" DESC
       LIMIT 8`,
      queryParams
    );

    // 8. Overdue Severity Breakdown
    const overdueRes = await pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE due_date >= CURRENT_DATE - INTERVAL '7 days' AND due_date < CURRENT_DATE) AS "overdue1to7",
         COUNT(*) FILTER (WHERE due_date >= CURRENT_DATE - INTERVAL '14 days' AND due_date < CURRENT_DATE - INTERVAL '7 days') AS "overdue8to14",
         COUNT(*) FILTER (WHERE due_date >= CURRENT_DATE - INTERVAL '30 days' AND due_date < CURRENT_DATE - INTERVAL '14 days') AS "overdue15to30",
         COUNT(*) FILTER (WHERE due_date < CURRENT_DATE - INTERVAL '30 days') AS "overdue30plus"
       FROM circulation_records
       WHERE tenant_id = $1 AND status = 'issued' AND due_date < CURRENT_DATE ${branchWhere}`,
      queryParams
    );

    // 9. Dynamic Circulation Time-Series Trends
    let timeSeriesSql = '';
    const isYearOrAll = ['year', 'this_year', 'all_time', 'all', 'quarter'].includes(dateRange);

    if (isYearOrAll) {
      // Monthly time-series points (12 months)
      timeSeriesSql = `
        SELECT
          to_char(d.month, 'Mon YY') AS label,
          d.month AS "sortKey",
          COALESCE(iss.count, 0) AS issues,
          COALESCE(ret.count, 0) AS returns
        FROM generate_series(date_trunc('month', CURRENT_DATE - INTERVAL '11 months'), date_trunc('month', CURRENT_DATE), INTERVAL '1 month') AS d(month)
        LEFT JOIN (
          SELECT date_trunc('month', issued_at) AS month, COUNT(*) AS count
          FROM circulation_records
          WHERE tenant_id = $1 ${branchWhere} AND issued_at >= CURRENT_DATE - INTERVAL '12 months'
          GROUP BY date_trunc('month', issued_at)
        ) iss ON iss.month = d.month
        LEFT JOIN (
          SELECT date_trunc('month', returned_at) AS month, COUNT(*) AS count
          FROM circulation_records
          WHERE tenant_id = $1 ${branchWhere} AND returned_at >= CURRENT_DATE - INTERVAL '12 months'
          GROUP BY date_trunc('month', returned_at)
        ) ret ON ret.month = d.month
        ORDER BY d.month ASC
      `;
    } else if (dateRange === '7days' || dateRange === 'today' || dateRange === 'this_week') {
      // 7-day daily points
      timeSeriesSql = `
        SELECT
          to_char(d.day, 'Dy') AS label,
          d.day AS "sortKey",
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
        ORDER BY d.day ASC
      `;
    } else {
      // Default 30-day daily points grouped by week or daily points
      timeSeriesSql = `
        SELECT
          to_char(d.day, 'DD Mon') AS label,
          d.day AS "sortKey",
          COALESCE(iss.count, 0) AS issues,
          COALESCE(ret.count, 0) AS returns
        FROM generate_series(CURRENT_DATE - INTERVAL '14 days', CURRENT_DATE, INTERVAL '1 day') AS d(day)
        LEFT JOIN (
          SELECT issued_at::date AS day, COUNT(*) AS count
          FROM circulation_records
          WHERE tenant_id = $1 ${branchWhere} AND issued_at::date >= CURRENT_DATE - INTERVAL '14 days'
          GROUP BY issued_at::date
        ) iss ON iss.day = d.day
        LEFT JOIN (
          SELECT returned_at::date AS day, COUNT(*) AS count
          FROM circulation_records
          WHERE tenant_id = $1 ${branchWhere} AND returned_at::date >= CURRENT_DATE - INTERVAL '14 days'
          GROUP BY returned_at::date
        ) ret ON ret.day = d.day
        ORDER BY d.day ASC
      `;
    }

    const timeSeriesRes = await pool.query(timeSeriesSql, queryParams);

    // 10. Multi-Branch Distribution Breakdown
    const branchRes = await pool.query(
      `SELECT
         b.id, b.name AS branch, b.code AS "branchCode",
         (SELECT COUNT(*) FROM book_copies bc WHERE bc.branch_id = b.id AND bc.tenant_id = $1) AS "totalCopies",
         COUNT(cr.id) AS "borrowCount",
         COUNT(DISTINCT cr.member_id) AS "activeMembers",
         COALESCE(SUM(cr.fine_paid), 0) AS "finesCollected"
       FROM branches b
       LEFT JOIN circulation_records cr ON cr.branch_id = b.id AND cr.tenant_id = $1
       WHERE b.tenant_id = $1 AND b.is_active = true
       GROUP BY b.id, b.name, b.code
       ORDER BY "borrowCount" DESC`,
      [tenantId]
    );

    return {
      circKpi: circKpiRes.rows[0] || {},
      inv: invRes.rows[0] || {},
      member: memberRes.rows[0] || {},
      fine: fineRes.rows[0] || {},
      reservations: reservationsRes.rows[0] || {},
      guests: guestsRes.rows[0] || {},
      categories: categoryRes.rows || [],
      overdueSeverity: overdueRes.rows[0] || {},
      timeSeries: timeSeriesRes.rows || [],
      weeklyRows: timeSeriesRes.rows.map(r => ({ day: r.label, issues: r.issues, returns: r.returns })),
      branchRows: branchRes.rows || []
    };
  }

  async getCirculationReport(tenantId, branchId, dateRange = '30days', startDate = null, endDate = null) {
    const issuedDateFilter = getDateFilterClause('cr.issued_at', dateRange, startDate, endDate);
    let branchWhere = '';
    const queryParams = [tenantId];
    if (branchId) {
      queryParams.push(branchId);
      branchWhere = ' AND cr.branch_id = $2';
    }

    // 1. Transaction Ledger
    const ledgerRes = await pool.query(
      `SELECT cr.id, b.title, b.isbn, b.category, u.full_name AS "memberName", u.email AS "memberEmail",
              br.name AS "branchName", cr.issued_at AS "issuedAt", cr.due_date AS "dueDate",
              cr.returned_at AS "returnedAt", cr.status, cr.fine_amount AS "fineAmount", cr.fine_paid AS "finePaid"
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       JOIN users u ON u.id = cr.member_id
       LEFT JOIN branches br ON br.id = cr.branch_id
       WHERE cr.tenant_id = $1 ${branchWhere} AND ${issuedDateFilter}
       ORDER BY cr.issued_at DESC LIMIT 150`,
      queryParams
    );

    // 2. Summary stats for the filtered period
    const summaryRes = await pool.query(
      `SELECT
         COUNT(*) AS "totalTransactions",
         COUNT(*) FILTER (WHERE cr.status = 'issued' AND cr.due_date >= CURRENT_DATE) AS "activeLoans",
         COUNT(*) FILTER (WHERE cr.status = 'issued' AND cr.due_date < CURRENT_DATE) AS "overdueLoans",
         COUNT(*) FILTER (WHERE cr.status = 'returned') AS "returnedLoans",
         COALESCE(SUM(cr.fine_amount), 0) AS "totalFines",
         COALESCE(SUM(cr.fine_paid), 0) AS "finesCollected"
       FROM circulation_records cr
       WHERE cr.tenant_id = $1 ${branchWhere} AND ${issuedDateFilter}`,
      queryParams
    );

    // 3. Most issued books in this period
    const topBooksRes = await pool.query(
      `SELECT b.title, b.author, b.category, COUNT(cr.id) AS "issuesCount"
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       WHERE cr.tenant_id = $1 ${branchWhere} AND ${issuedDateFilter}
       GROUP BY b.id, b.title, b.author, b.category
       ORDER BY "issuesCount" DESC LIMIT 6`,
      queryParams
    );

    return {
      summary: summaryRes.rows[0] || {},
      topIssuedBooks: topBooksRes.rows || [],
      records: ledgerRes.rows || []
    };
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
         COUNT(*) FILTER (WHERE status = 'in_transit' OR status = 'in_repair') AS "inTransit",
         COUNT(*) FILTER (WHERE status = 'lost' OR condition = 'lost') AS "lost",
         COUNT(*) FILTER (WHERE status = 'damaged' OR condition = 'damaged') AS "damaged"
       FROM book_copies
       WHERE tenant_id = $1 ${branchWhere}`,
      queryParams
    );

    const categoriesRes = await pool.query(
      `SELECT
         COALESCE(NULLIF(TRIM(b.category), ''), 'General') AS category,
         COUNT(bc.id) AS "totalCopies",
         COUNT(bc.id) FILTER (WHERE bc.status = 'available') AS "availableCopies",
         COUNT(bc.id) FILTER (WHERE bc.status = 'issued') AS "issuedCopies"
       FROM books b
       JOIN book_copies bc ON bc.book_id = b.id
       WHERE b.tenant_id = $1 AND bc.tenant_id = $1 ${branchId ? 'AND bc.branch_id = $2' : ''}
       GROUP BY COALESCE(NULLIF(TRIM(b.category), ''), 'General')
       ORDER BY "totalCopies" DESC LIMIT 10`,
      queryParams
    );

    const conditionRes = await pool.query(
      `SELECT
         COALESCE(condition, 'good') AS condition,
         COUNT(*) AS count
       FROM book_copies
       WHERE tenant_id = $1 ${branchWhere}
       GROUP BY COALESCE(condition, 'good')`,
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
      summary: summaryRes.rows[0] || {},
      categories: categoriesRes.rows || [],
      conditions: conditionRes.rows || [],
      shelves: shelfRes.rows || []
    };
  }

  async getBooksCatalogReport(tenantId, branchId = null) {
    let branchWhere = '';
    const queryParams = [tenantId];
    if (branchId) {
      queryParams.push(branchId);
      branchWhere = ' AND bc.branch_id = $2';
    }

    const popularRes = await pool.query(
      `SELECT b.id, b.title, b.author, b.category,
              COUNT(DISTINCT cr.id) AS "issuesCount",
              COUNT(DISTINCT res.id) AS "reservationsCount",
              COUNT(DISTINCT ce.id) AS "renewalsCount",
              ((COUNT(DISTINCT cr.id) * 5) + (COUNT(DISTINCT res.id) * 10) + (COUNT(DISTINCT ce.id) * 3)) AS "popularityScore",
              (SELECT COUNT(*) FROM book_copies bc2 WHERE bc2.book_id = b.id AND bc2.tenant_id = $1 AND bc2.status = 'available' ${branchId ? 'AND bc2.branch_id = $2' : ''}) AS "availableCopies",
              (SELECT COUNT(*) FROM book_copies bc3 WHERE bc3.book_id = b.id AND bc3.tenant_id = $1 ${branchId ? 'AND bc3.branch_id = $2' : ''}) AS "totalCopies"
       FROM books b
       LEFT JOIN book_copies bc ON bc.book_id = b.id AND bc.tenant_id = $1 ${branchWhere}
       LEFT JOIN circulation_records cr ON cr.copy_id = bc.id
       LEFT JOIN circulation_events ce ON ce.circulation_id = cr.id AND ce.event_type = 'renew'
       LEFT JOIN reservations res ON res.book_id = b.id AND res.status IN ('pending', 'notified', 'ready')
       WHERE b.tenant_id = $1 AND b.is_active = true
       GROUP BY b.id, b.title, b.author, b.category
       ORDER BY "popularityScore" DESC, "issuesCount" DESC LIMIT 15`,
      queryParams
    );

    const deadStockRes = await pool.query(
      `SELECT b.id, b.title, b.author, b.category, b.created_at AS "addedAt", MAX(cr.issued_at) AS "lastBorrowedAt",
              (SELECT COUNT(*) FROM book_copies bc2 WHERE bc2.book_id = b.id AND bc2.tenant_id = $1 ${branchId ? 'AND bc2.branch_id = $2' : ''}) AS "stockCopies"
       FROM books b
       LEFT JOIN book_copies bc ON bc.book_id = b.id AND bc.tenant_id = $1 ${branchWhere}
       LEFT JOIN circulation_records cr ON cr.copy_id = bc.id
       WHERE b.tenant_id = $1 AND b.is_active = true
       GROUP BY b.id, b.title, b.author, b.category, b.created_at
       HAVING MAX(cr.issued_at) IS NULL OR MAX(cr.issued_at) < CURRENT_DATE - INTERVAL '90 days'
       ORDER BY "lastBorrowedAt" ASC NULLS FIRST LIMIT 20`,
      queryParams
    );

    return {
      popularBooks: popularRes.rows || [],
      deadStockBooks: deadStockRes.rows || []
    };
  }

  async getMembersReport(tenantId, branchId = null) {
    let branchWhere = '';
    const queryParams = [tenantId];
    if (branchId) {
      queryParams.push(branchId);
      branchWhere = ' AND u.branch_id = $2';
    }

    const membersRes = await pool.query(
      `SELECT u.id, u.full_name AS "name", u.email, u.created_at AS "registeredAt",
              br.name AS "branchName",
              COUNT(cr.id) AS "totalBorrows",
              COUNT(cr.id) FILTER (WHERE cr.status = 'issued') AS "activeLoans",
              MAX(cr.issued_at) AS "lastActivityAt",
              COALESCE(SUM(cr.fine_amount - cr.fine_paid), 0) AS "outstandingFines"
       FROM users u
       LEFT JOIN branches br ON br.id = u.branch_id
       LEFT JOIN circulation_records cr ON cr.member_id = u.id
       WHERE u.tenant_id = $1 AND u.role = 'member' AND u.is_active = true ${branchWhere}
       GROUP BY u.id, u.full_name, u.email, u.created_at, br.name
       ORDER BY "totalBorrows" DESC LIMIT 50`,
      queryParams
    );

    const memberKpi = await pool.query(
      `SELECT
         COUNT(DISTINCT u.id) AS "totalMembers",
         COUNT(DISTINCT cr.member_id) AS "activeBorrowers",
         COUNT(DISTINCT cr.member_id) FILTER (WHERE cr.status = 'issued' AND cr.due_date < CURRENT_DATE) AS "membersWithOverdues",
         COALESCE(SUM(cr.fine_amount - cr.fine_paid), 0) AS "totalFinesDue"
       FROM users u
       LEFT JOIN circulation_records cr ON cr.member_id = u.id
       WHERE u.tenant_id = $1 AND u.role = 'member' AND u.is_active = true ${branchWhere}`,
      queryParams
    );

    return {
      kpi: memberKpi.rows[0] || {},
      members: membersRes.rows || []
    };
  }

  async getStaffReport(tenantId, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bId = isUuid ? branchId : null;
    const bFilter = bId ? `AND (u.branch_id = '${bId}' OR EXISTS (SELECT 1 FROM user_branch_access uba WHERE uba.user_id = u.id AND uba.branch_id = '${bId}'))` : '';

    const staffRes = await pool.query(
      `SELECT u.id, u.full_name AS "name", u.email, u.role, br.name AS "branchName",
              COUNT(ce.id) AS "issuesProcessed"
       FROM users u
       LEFT JOIN branches br ON br.id = u.branch_id
       LEFT JOIN circulation_events ce ON ce.actor_id = u.id AND ce.tenant_id = $1
       WHERE u.tenant_id = $1 AND u.role IN ('tenant_admin', 'librarian', 'assistant_librarian') ${bFilter}
       GROUP BY u.id, u.full_name, u.email, u.role, br.name
       ORDER BY "issuesProcessed" DESC`,
      [tenantId]
    );
    return staffRes.rows || [];
  }

  async getBranchComparisonReport(tenantId) {
    const branchRes = await pool.query(
      `SELECT b.id, b.name AS "branchName", b.code AS "branchCode",
              (SELECT COUNT(*) FROM book_copies bc WHERE bc.branch_id = b.id AND bc.tenant_id = $1) AS "totalCopies",
              (SELECT COUNT(*) FROM book_copies bc WHERE bc.branch_id = b.id AND bc.tenant_id = $1 AND bc.status = 'available') AS "availableCopies",
              (SELECT COUNT(*) FROM users u WHERE u.branch_id = b.id AND u.tenant_id = $1 AND u.role = 'member') AS "membersCount",
              (SELECT COUNT(*) FROM circulation_records cr WHERE cr.branch_id = b.id AND cr.tenant_id = $1) AS "issuesCount",
              (SELECT COUNT(*) FROM circulation_records cr WHERE cr.branch_id = b.id AND cr.tenant_id = $1 AND cr.status = 'issued') AS "activeLoans",
              (SELECT COUNT(*) FROM circulation_records cr WHERE cr.branch_id = b.id AND cr.tenant_id = $1 AND cr.status = 'issued' AND cr.due_date < CURRENT_DATE) AS "overdueLoans",
              (SELECT COALESCE(SUM(cr.fine_paid), 0) FROM circulation_records cr WHERE cr.branch_id = b.id AND cr.tenant_id = $1) AS "finesCollected"
       FROM branches b
       WHERE b.tenant_id = $1 AND b.is_active = true
       ORDER BY b.name ASC`,
      [tenantId]
    );
    return branchRes.rows || [];
  }

  async getDigitalReport(tenantId) {
    const digRes = await pool.query(
      `SELECT db.id, db.title, db.file_format AS "fileFormat", db.max_seats AS "maxSeats",
              (SELECT COUNT(*) FROM digital_sessions ds WHERE ds.digital_book_id = db.id AND ds.status = 'active') AS "activeSessions"
       FROM digital_books db
       WHERE db.tenant_id = $1`,
      [tenantId]
    );
    return digRes.rows || [];
  }

  async getKioskReport(tenantId, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bId = isUuid ? branchId : null;
    const bFilter = bId ? `AND branch_id = '${bId}'` : '';

    const kioskRes = await pool.query(
      `SELECT COUNT(*) AS "kioskTransactions"
       FROM circulation_records
       WHERE tenant_id = $1 ${bFilter} AND notes LIKE '%Kiosk%'`,
      [tenantId]
    );
    return kioskRes.rows[0] || {};
  }

  async getAuditReport(tenantId, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bId = isUuid ? branchId : null;
    const bFilter = bId ? `AND (al.branch_id = '${bId}' OR al.branch_id IS NULL)` : '';

    const auditRes = await pool.query(
      `SELECT al.id, al.action, al.resource_type AS "resourceType", al.timestamp AS "createdAt",
              u.full_name AS "actorName", u.email AS "actorEmail"
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.user_id
       WHERE al.tenant_id = $1 ${bFilter}
       ORDER BY al.timestamp DESC LIMIT 50`,
      [tenantId]
    );
    return auditRes.rows || [];
  }

  async getExportRows(tenantId, { reportType = 'circulation', branchId = null, dateRange = '30days', startDate = null, endDate = null } = {}) {
    const issuedDateFilter = getDateFilterClause('cr.issued_at', dateRange, startDate, endDate);
    let branchWhere = '';
    const queryParams = [tenantId];
    if (branchId) {
      queryParams.push(branchId);
      branchWhere = ' AND cr.branch_id = $2';
    }

    if (reportType === 'inventory') {
      const invParams = [tenantId];
      let invBranchWhere = '';
      if (branchId) {
        invParams.push(branchId);
        invBranchWhere = ' AND bc.branch_id = $2';
      }
      const invRes = await pool.query(
        `SELECT bc.barcode, b.title, b.isbn, b.category, bc.status, bc.condition, br.name AS branch, s.name AS shelf
         FROM book_copies bc
         JOIN books b ON b.id = bc.book_id
         LEFT JOIN branches br ON br.id = bc.branch_id
         LEFT JOIN shelves s ON s.id = bc.shelf_id
         WHERE bc.tenant_id = $1 ${invBranchWhere}
         ORDER BY b.title ASC LIMIT 500`,
        invParams
      );
      return { type: 'inventory', rows: invRes.rows };
    }

    if (reportType === 'books' || reportType === 'books-catalog') {
      const bParams = [tenantId];
      let bBranchWhere = '';
      if (branchId) {
        bParams.push(branchId);
        bBranchWhere = ' AND EXISTS (SELECT 1 FROM book_copies bc WHERE bc.book_id = b.id AND bc.branch_id = $2)';
      }
      const bRes = await pool.query(
        `SELECT b.title, b.isbn, b.author, b.category, b.publisher, b.publish_year,
                (SELECT COUNT(*) FROM book_copies bc WHERE bc.book_id = b.id AND bc.tenant_id = $1 ${branchId ? `AND bc.branch_id = '${branchId}'` : ''}) AS total_copies,
                (SELECT COUNT(*) FROM book_copies bc WHERE bc.book_id = b.id AND bc.tenant_id = $1 ${branchId ? `AND bc.branch_id = '${branchId}'` : ''} AND bc.status = 'available') AS available_copies
         FROM books b
         WHERE b.tenant_id = $1 AND b.is_active = true ${bBranchWhere}
         ORDER BY b.title ASC LIMIT 500`,
        bParams
      );
      return { type: 'books', rows: bRes.rows };
    }

    if (reportType === 'members' || reportType === 'members-directory') {
      const mParams = [tenantId];
      let mBranchWhere = '';
      if (branchId) {
        mParams.push(branchId);
        mBranchWhere = ' AND u.branch_id = $2';
      }
      const mRes = await pool.query(
        `SELECT u.full_name, u.email, u.role, br.name AS branch, u.created_at AS registered_at,
                COUNT(cr.id) AS total_borrows,
                COALESCE(SUM(cr.fine_amount - cr.fine_paid), 0) AS outstanding_fines
         FROM users u
         LEFT JOIN branches br ON br.id = u.branch_id
         LEFT JOIN circulation_records cr ON cr.member_id = u.id
         WHERE u.tenant_id = $1 AND u.role = 'member' ${mBranchWhere}
         GROUP BY u.id, u.full_name, u.email, u.role, br.name, u.created_at
         ORDER BY total_borrows DESC LIMIT 500`,
        mParams
      );
      return { type: 'members', rows: mRes.rows };
    }

    if (reportType === 'staff') {
      const sParams = [tenantId];
      let sBranchWhere = '';
      if (branchId) {
        sParams.push(branchId);
        sBranchWhere = ` AND (u.branch_id = $2 OR EXISTS (SELECT 1 FROM user_branch_access uba WHERE uba.user_id = u.id AND uba.branch_id = $2))`;
      }
      const sRes = await pool.query(
        `SELECT u.full_name, u.email, u.role, br.name AS branch, COUNT(ce.id) AS issues_processed
         FROM users u
         LEFT JOIN branches br ON br.id = u.branch_id
         LEFT JOIN circulation_events ce ON ce.actor_id = u.id AND ce.tenant_id = $1
         WHERE u.tenant_id = $1 AND u.role IN ('tenant_admin', 'librarian', 'assistant_librarian') ${sBranchWhere}
         GROUP BY u.id, u.full_name, u.email, u.role, br.name
         ORDER BY issues_processed DESC LIMIT 500`,
        sParams
      );
      return { type: 'staff', rows: sRes.rows };
    }

    if (reportType === 'branches' || reportType === 'branch-comparison') {
      const brRes = await pool.query(
        `SELECT b.name AS branch_name, b.code AS branch_code,
                (SELECT COUNT(*) FROM book_copies bc WHERE bc.branch_id = b.id AND bc.tenant_id = $1) AS total_copies,
                (SELECT COUNT(*) FROM users u WHERE u.branch_id = b.id AND u.tenant_id = $1 AND u.role = 'member') AS total_members,
                (SELECT COUNT(*) FROM circulation_records cr WHERE cr.branch_id = b.id AND cr.tenant_id = $1) AS total_issues,
                (SELECT COALESCE(SUM(cr.fine_paid), 0) FROM circulation_records cr WHERE cr.branch_id = b.id AND cr.tenant_id = $1) AS fines_collected
         FROM branches b
         WHERE b.tenant_id = $1 AND b.is_active = true
         ORDER BY b.name ASC`,
        [tenantId]
      );
      return { type: 'branches', rows: brRes.rows };
    }

    // Default: Circulation export
    const result = await pool.query(
      `SELECT cr.id, b.title, b.isbn, b.category, u.full_name AS member, u.email AS member_email,
              br.name AS branch, cr.issued_at, cr.due_date, cr.returned_at, cr.status, cr.fine_amount, cr.fine_paid
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       JOIN users u ON u.id = cr.member_id
       LEFT JOIN branches br ON br.id = cr.branch_id
       WHERE cr.tenant_id = $1 ${branchWhere} AND ${issuedDateFilter}
       ORDER BY cr.issued_at DESC LIMIT 500`,
      queryParams
    );
    return { type: 'circulation', rows: result.rows };
  }
}

module.exports = new AnalyticsRepository();
