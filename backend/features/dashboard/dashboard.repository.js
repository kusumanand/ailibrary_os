const pool = require('../../db/pool');

const scalar = async (sql, params) => (await pool.query(sql, params)).rows[0];

async function tenantOverview(tenantId) {
  return scalar(`SELECT
    (SELECT COUNT(*) FROM books WHERE tenant_id=$1) AS "totalBooks",
    (SELECT COUNT(*) FROM users WHERE tenant_id=$1 AND role='member') AS "totalMembers",
    (SELECT COUNT(*) FROM book_copies WHERE tenant_id=$1 AND status='issued') AS "booksIssued",
    (SELECT COUNT(*) FROM circulation_records WHERE tenant_id=$1 AND status IN ('issued','overdue') AND due_date<CURRENT_DATE) AS "overdueBooks",
    (SELECT COUNT(*) FROM book_copies WHERE tenant_id=$1 AND status='available') AS "availableBooks",
    (SELECT COUNT(*) FROM reservations WHERE tenant_id=$1 AND status='pending') AS reservations,
    (SELECT COALESCE(SUM(GREATEST(fine_amount-fine_paid,0)),0) FROM circulation_records WHERE tenant_id=$1) AS "outstandingFines",
    (SELECT COUNT(*) FROM circulation_events WHERE tenant_id=$1 AND created_at::date=CURRENT_DATE) AS "todayTransactions"`, [tenantId]);
}

async function activity(tenantId, days) {
  const result = await pool.query(`WITH dates AS (SELECT generate_series(CURRENT_DATE - ($2::int - 1), CURRENT_DATE, '1 day')::date AS day), events AS (
    SELECT created_at::date AS day, event_type, COUNT(*) AS count FROM circulation_events WHERE tenant_id=$1 AND created_at >= CURRENT_DATE - ($2::int - 1) GROUP BY 1,2
  ), reservation_events AS (SELECT created_at::date AS day, COUNT(*) AS count FROM reservations WHERE tenant_id=$1 AND created_at >= CURRENT_DATE - ($2::int - 1) GROUP BY 1)
  SELECT dates.day, COALESCE(SUM(events.count) FILTER (WHERE event_type='issue'),0) AS issued, COALESCE(SUM(events.count) FILTER (WHERE event_type='return'),0) AS returned, COALESCE(SUM(events.count) FILTER (WHERE event_type='renew'),0) AS renewed, COALESCE(MAX(reservation_events.count),0) AS reservations
  FROM dates LEFT JOIN events ON events.day=dates.day LEFT JOIN reservation_events ON reservation_events.day=dates.day GROUP BY dates.day ORDER BY dates.day`, [tenantId, days]);
  return result.rows;
}

async function tenantDetails(tenantId, page, limit) {
  const offset = (page - 1) * limit;
  const [circulation, overdue, popular, memberSummary, activeMembers, statuses, lowStock, categories, staffSummary, staffActivity, subscription, notifications, transactions] = await Promise.all([
    pool.query(`SELECT status, COUNT(*) count FROM book_copies WHERE tenant_id=$1 GROUP BY status`, [tenantId]),
    scalar(`SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE due_date < CURRENT_DATE-7) AS "sevenPlus", COALESCE(SUM(GREATEST(fine_amount-fine_paid,0)),0) AS outstanding, COALESCE(SUM(fine_paid),0) AS collected, COUNT(DISTINCT member_id) AS "membersWithOverdues" FROM circulation_records WHERE tenant_id=$1 AND status IN ('issued','overdue') AND due_date<CURRENT_DATE`, [tenantId]),
    pool.query(`SELECT b.id, b.title AS book, b.category, COUNT(cr.id) AS "issueCount", COUNT(bc.id) FILTER (WHERE bc.status='available') AS "availableCopies" FROM books b LEFT JOIN circulation_records cr ON cr.copy_id IN (SELECT id FROM book_copies WHERE book_id=b.id AND tenant_id=$1) LEFT JOIN book_copies bc ON bc.book_id=b.id AND bc.tenant_id=$1 WHERE b.tenant_id=$1 GROUP BY b.id ORDER BY COUNT(cr.id) DESC, b.title ASC LIMIT 10`, [tenantId]),
    scalar(`SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM circulation_records cr WHERE cr.tenant_id=$1 AND cr.member_id=users.id AND cr.status IN ('issued','overdue'))) AS active, COUNT(*) FILTER (WHERE NOT EXISTS (SELECT 1 FROM circulation_records cr WHERE cr.tenant_id=$1 AND cr.member_id=users.id)) AS inactive, COUNT(*) FILTER (WHERE created_at >= date_trunc('month',CURRENT_DATE)) AS "newThisMonth", COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM circulation_records cr WHERE cr.tenant_id=$1 AND cr.member_id=users.id AND cr.status IN ('issued','overdue') AND cr.due_date<CURRENT_DATE)) AS "withOverdues" FROM users WHERE tenant_id=$1 AND role='member'`, [tenantId]),
    pool.query(`SELECT u.full_name AS member, COUNT(cr.id) AS transactions FROM users u JOIN circulation_records cr ON cr.member_id=u.id AND cr.tenant_id=$1 WHERE u.tenant_id=$1 AND u.role='member' GROUP BY u.id ORDER BY COUNT(cr.id) DESC LIMIT 5`, [tenantId]),
    pool.query(`SELECT status, COUNT(*) count FROM book_copies WHERE tenant_id=$1 GROUP BY status`, [tenantId]),
    scalar(`SELECT COUNT(*) AS "lowStockTitles" FROM (SELECT b.id FROM books b LEFT JOIN book_copies bc ON bc.book_id=b.id AND bc.tenant_id=$1 WHERE b.tenant_id=$1 GROUP BY b.id HAVING COUNT(bc.id) FILTER (WHERE bc.status='available') <= 1) x`, [tenantId]),
    pool.query(`SELECT COALESCE(category,'Uncategorized') AS category, COUNT(*) count FROM books WHERE tenant_id=$1 GROUP BY 1 ORDER BY count DESC, category`, [tenantId]),
    scalar(`SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE-INTERVAL '90 days') AS active FROM users WHERE tenant_id=$1 AND role IN ('tenant_admin','librarian','assistant_librarian')`, [tenantId]),
    pool.query(`SELECT u.full_name AS staff, COUNT(e.id) AS transactions FROM users u LEFT JOIN circulation_events e ON e.actor_id=u.id AND e.tenant_id=$1 WHERE u.tenant_id=$1 AND u.role IN ('tenant_admin','librarian','assistant_librarian') GROUP BY u.id ORDER BY COUNT(e.id) DESC LIMIT 5`, [tenantId]),
    scalar(`SELECT t.subscription_tier AS plan, t.is_active AS "planStatus", t.max_books AS "bookLimit", t.max_branches AS "branchLimit", (SELECT COUNT(*) FROM users WHERE tenant_id=t.id AND role='member') AS members, (SELECT COUNT(*) FROM books WHERE tenant_id=t.id) AS books, (SELECT COUNT(*) FROM users WHERE tenant_id=t.id AND role IN ('tenant_admin','librarian','assistant_librarian')) AS staff, (SELECT COUNT(*) FROM branches WHERE tenant_id=t.id) AS branches FROM tenants t WHERE t.id=$1`, [tenantId]),
    pool.query(`SELECT type, title, detail, href FROM (SELECT 'overdue' type, 'Overdue books' title, COUNT(*)::text || ' books require attention' detail, '/dashboard?tab=circulation' href FROM circulation_records WHERE tenant_id=$1 AND status IN ('issued','overdue') AND due_date<CURRENT_DATE UNION ALL SELECT 'due_today','Books due today',COUNT(*)::text || ' books are due today','/dashboard?tab=circulation' FROM circulation_records WHERE tenant_id=$1 AND status IN ('issued','overdue') AND due_date=CURRENT_DATE UNION ALL SELECT 'reservations','Pending reservations',COUNT(*)::text || ' pending reservations','/dashboard?tab=circulation' FROM reservations WHERE tenant_id=$1 AND status='pending' UNION ALL SELECT 'members','New members',COUNT(*)::text || ' new members this month','/dashboard?tab=members' FROM users WHERE tenant_id=$1 AND role='member' AND created_at>=date_trunc('month',CURRENT_DATE)) a WHERE detail NOT LIKE '0 %'`, [tenantId]),
    pool.query(`SELECT * FROM (SELECT e.created_at AS date, e.event_type AS transaction, u.full_name AS member, b.title AS book, s.full_name AS staff, 'completed' AS status FROM circulation_events e LEFT JOIN circulation_records cr ON cr.id=e.circulation_id LEFT JOIN users u ON u.id=cr.member_id LEFT JOIN users s ON s.id=e.actor_id LEFT JOIN book_copies bc ON bc.id=cr.copy_id LEFT JOIN books b ON b.id=bc.book_id WHERE e.tenant_id=$1 UNION ALL SELECT r.created_at, 'reservation', u.full_name, b.title, NULL, r.status FROM reservations r JOIN users u ON u.id=r.member_id JOIN books b ON b.id=r.book_id WHERE r.tenant_id=$1) x ORDER BY date DESC LIMIT $2 OFFSET $3`, [tenantId, limit, offset])
  ]);
  return { circulation: circulation.rows, overdue, popular: popular.rows, members: { summary: memberSummary, active: activeMembers.rows }, inventory: { statuses: statuses.rows, lowStockTitles: lowStock.lowStockTitles }, categories: categories.rows, staff: { summary: staffSummary, activity: staffActivity.rows }, subscription, notifications: notifications.rows, transactions: transactions.rows, page, limit };
}

async function memberDashboard(tenantId, userId) {
  const [summary, history] = await Promise.all([
    scalar(`SELECT (SELECT COUNT(*) FROM circulation_records WHERE tenant_id=$1 AND member_id=$2 AND status IN ('issued','overdue')) AS "borrowedBooks", (SELECT COUNT(*) FROM circulation_records WHERE tenant_id=$1 AND member_id=$2 AND status IN ('issued','overdue') AND due_date BETWEEN CURRENT_DATE AND CURRENT_DATE+INTERVAL '3 days') AS "dueSoon", (SELECT COUNT(*) FROM circulation_records WHERE tenant_id=$1 AND member_id=$2 AND status IN ('issued','overdue') AND due_date<CURRENT_DATE) AS overdue, (SELECT COUNT(*) FROM reservations WHERE tenant_id=$1 AND member_id=$2 AND status='pending') AS reservations, (SELECT COALESCE(SUM(GREATEST(fine_amount-fine_paid,0)),0) FROM circulation_records WHERE tenant_id=$1 AND member_id=$2) AS "outstandingFine", (SELECT wallet_balance FROM users WHERE id=$2 AND tenant_id=$1) AS "walletBalance"`, [tenantId, userId]),
    pool.query(`SELECT cr.id,b.title,cr.due_date AS "dueDate",cr.status FROM circulation_records cr JOIN book_copies bc ON bc.id=cr.copy_id JOIN books b ON b.id=bc.book_id WHERE cr.tenant_id=$1 AND cr.member_id=$2 ORDER BY cr.issued_at DESC LIMIT 20`, [tenantId, userId])
  ]);
  return { summary, history: history.rows };
}

async function platformDashboard() { return scalar(`SELECT (SELECT COUNT(*) FROM tenants) AS "totalTenants", (SELECT COUNT(*) FROM tenants WHERE is_active) AS "activeTenants", (SELECT COUNT(*) FROM users) AS "totalUsers", (SELECT COUNT(*) FROM books) AS "totalBooks", json_agg(json_build_object('plan',subscription_tier,'count',count) ORDER BY subscription_tier) AS "subscriptionDistribution" FROM (SELECT subscription_tier,COUNT(*) count FROM tenants GROUP BY subscription_tier) x`); }
module.exports = { tenantOverview, activity, tenantDetails, memberDashboard, platformDashboard };
