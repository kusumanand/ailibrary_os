const express = require('express');
const pool = require('../db/pool');
const { authenticate, requireTenant, requirePermission } = require('../middleware/rbac');

const router = express.Router();

router.use(authenticate, requireTenant);

// GET /api/analytics/summary — real aggregated stats
router.get('/summary', requirePermission('REPORT_VIEW'), async (req, res) => {
  try {
    const tenantId = req.tenantId;

    const todayCountsResult = await pool.query(
      `SELECT
         (SELECT COUNT(*) FROM circulation_records WHERE tenant_id = $1 AND issued_at::date = CURRENT_DATE) AS "dailyIssues",
         (SELECT COUNT(*) FROM circulation_records WHERE tenant_id = $1 AND returned_at::date = CURRENT_DATE) AS "dailyReturns",
         (SELECT COUNT(*) FROM circulation_records WHERE tenant_id = $1 AND status = 'issued' AND due_date < CURRENT_DATE) AS "activeOverdues"`,
      [tenantId]
    );

    const fineRevenueResult = await pool.query(
      `SELECT COALESCE(SUM(fine_paid), 0) AS "fineRevenueCollected"
       FROM circulation_records WHERE tenant_id = $1`,
      [tenantId]
    );

    const weeklyResult = await pool.query(
      `SELECT
         to_char(d.day, 'Dy') AS day,
         COALESCE(iss.count, 0) AS issues,
         COALESCE(ret.count, 0) AS returns
       FROM generate_series(CURRENT_DATE - INTERVAL '6 days', CURRENT_DATE, INTERVAL '1 day') AS d(day)
       LEFT JOIN (
         SELECT issued_at::date AS day, COUNT(*) AS count
         FROM circulation_records
         WHERE tenant_id = $1 AND issued_at::date >= CURRENT_DATE - INTERVAL '6 days'
         GROUP BY issued_at::date
       ) iss ON iss.day = d.day
       LEFT JOIN (
         SELECT returned_at::date AS day, COUNT(*) AS count
         FROM circulation_records
         WHERE tenant_id = $1 AND returned_at::date >= CURRENT_DATE - INTERVAL '6 days'
         GROUP BY returned_at::date
       ) ret ON ret.day = d.day
       ORDER BY d.day ASC`,
      [tenantId]
    );

    const branchResult = await pool.query(
      `SELECT
         b.name AS branch,
         COUNT(cr.id) AS "borrowCount",
         COUNT(DISTINCT cr.member_id) AS "activeMembers"
       FROM branches b
       LEFT JOIN circulation_records cr ON cr.branch_id = b.id
       WHERE b.tenant_id = $1
       GROUP BY b.id, b.name
       ORDER BY "borrowCount" DESC`,
      [tenantId]
    );

    const totalBorrows = branchResult.rows.reduce((sum, r) => sum + parseInt(r.borrowCount), 0);
    const branches = branchResult.rows.map(r => ({
      branch: r.branch,
      activeMembers: parseInt(r.activeMembers),
      borrowShare: totalBorrows > 0 ? Math.round((parseInt(r.borrowCount) / totalBorrows) * 100) : 0
    }));

    res.json({
      dailyIssues: parseInt(todayCountsResult.rows[0].dailyIssues),
      dailyReturns: parseInt(todayCountsResult.rows[0].dailyReturns),
      activeOverdues: parseInt(todayCountsResult.rows[0].activeOverdues),
      fineRevenueCollected: parseFloat(fineRevenueResult.rows[0].fineRevenueCollected),
      weeklyCirculation: weeklyResult.rows.map(r => ({
        day: r.day.trim(),
        issues: parseInt(r.issues),
        returns: parseInt(r.returns)
      })),
      branches,
      totalBranches: branchResult.rows.length
    });
  } catch (err) {
    console.error('Analytics summary error:', err);
    res.status(500).json({ error: 'Internal server error while computing analytics' });
  }
});

// GET /api/analytics/reports/popular-books — most borrowed books (top 10)
router.get('/reports/popular-books', requirePermission('REPORT_VIEW'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT b.id, b.title, b.author, b.category, COUNT(cr.id) AS "borrowCount"
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       WHERE cr.tenant_id = $1
       GROUP BY b.id, b.title, b.author, b.category
       ORDER BY "borrowCount" DESC
       LIMIT 10`,
      [req.tenantId]
    );
    res.json(result.rows.map(r => ({ ...r, borrowCount: parseInt(r.borrowCount) })));
  } catch (err) {
    console.error('Popular books report error:', err);
    res.status(500).json({ error: 'Internal server error while generating popular books report' });
  }
});

// GET /api/analytics/reports/least-used-books — books never borrowed, or not borrowed in 90+ days (dead stock)
router.get('/reports/least-used-books', requirePermission('REPORT_VIEW'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT b.id, b.title, b.author, b.category, b.created_at AS "addedAt",
              MAX(cr.issued_at) AS "lastBorrowedAt"
       FROM books b
       LEFT JOIN book_copies bc ON bc.book_id = b.id
       LEFT JOIN circulation_records cr ON cr.copy_id = bc.id
       WHERE b.tenant_id = $1 AND b.is_active = true
       GROUP BY b.id, b.title, b.author, b.category, b.created_at
       HAVING MAX(cr.issued_at) IS NULL OR MAX(cr.issued_at) < CURRENT_DATE - INTERVAL '90 days'
       ORDER BY "lastBorrowedAt" ASC NULLS FIRST
       LIMIT 25`,
      [req.tenantId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Least used books report error:', err);
    res.status(500).json({ error: 'Internal server error while generating least-used books report' });
  }
});

// GET /api/analytics/reports/overdue — detailed list of currently overdue loans
router.get('/reports/overdue', requirePermission('REPORT_VIEW'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT cr.id, b.title, u.full_name AS "memberName", u.email AS "memberEmail",
              cr.due_date AS "dueDate", (CURRENT_DATE - cr.due_date) AS "daysOverdue",
              cr.fine_amount AS "fineAmount"
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       JOIN users u ON u.id = cr.member_id
       WHERE cr.tenant_id = $1 AND cr.status = 'issued' AND cr.due_date < CURRENT_DATE
       ORDER BY cr.due_date ASC`,
      [req.tenantId]
    );
    res.json(result.rows.map(r => ({ ...r, daysOverdue: parseInt(r.daysOverdue), fineAmount: parseFloat(r.fineAmount) })));
  } catch (err) {
    console.error('Overdue report error:', err);
    res.status(500).json({ error: 'Internal server error while generating overdue report' });
  }
});

// GET /api/analytics/reports/members — top borrowers and inactive members
router.get('/reports/members', requirePermission('REPORT_VIEW'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.full_name AS "name", u.email,
              COUNT(cr.id) AS "totalBorrows",
              MAX(cr.issued_at) AS "lastActivityAt",
              COALESCE(SUM(cr.fine_amount - cr.fine_paid), 0) AS "outstandingFines"
       FROM users u
       LEFT JOIN circulation_records cr ON cr.member_id = u.id
       WHERE u.tenant_id = $1 AND u.role = 'member' AND u.is_active = true
       GROUP BY u.id, u.full_name, u.email
       ORDER BY "totalBorrows" DESC
       LIMIT 25`,
      [req.tenantId]
    );
    res.json(result.rows.map(r => ({
      ...r,
      totalBorrows: parseInt(r.totalBorrows),
      outstandingFines: parseFloat(r.outstandingFines)
    })));
  } catch (err) {
    console.error('Member report error:', err);
    res.status(500).json({ error: 'Internal server error while generating member report' });
  }
});

// GET /api/analytics/reports/fines — collected vs outstanding fine breakdown
router.get('/reports/fines', requirePermission('REPORT_VIEW'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         COALESCE(SUM(fine_paid), 0) AS "totalCollected",
         COALESCE(SUM(fine_amount - fine_paid), 0) AS "totalOutstanding",
         COUNT(*) FILTER (WHERE fine_amount > 0) AS "recordsWithFines",
         COUNT(*) FILTER (WHERE fine_amount > fine_paid) AS "recordsWithOutstanding"
       FROM circulation_records
       WHERE tenant_id = $1`,
      [req.tenantId]
    );
    const row = result.rows[0];
    res.json({
      totalCollected: parseFloat(row.totalCollected),
      totalOutstanding: parseFloat(row.totalOutstanding),
      recordsWithFines: parseInt(row.recordsWithFines),
      recordsWithOutstanding: parseInt(row.recordsWithOutstanding)
    });
  } catch (err) {
    console.error('Fine report error:', err);
    res.status(500).json({ error: 'Internal server error while generating fine report' });
  }
});

module.exports = router;
