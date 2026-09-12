const pool = require('../../db/pool');

const scalar = async (sql, params) => (await pool.query(sql, params)).rows[0];

async function tenantOverview(tenantId, branchId = null) {
  const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
  const bId = isUuid ? branchId : null;
  const bFilter = bId ? `AND branch_id = '${bId}'` : '';
  const bFilterCr = bId ? `AND branch_id = '${bId}'` : '';
  const bFilterU = bId ? `AND (branch_id = '${bId}' OR EXISTS (SELECT 1 FROM user_branch_access uba WHERE uba.user_id = users.id AND uba.branch_id = '${bId}'))` : '';
  const bFilterStaff = bId ? `AND (branch_id = '${bId}' OR EXISTS (SELECT 1 FROM user_branch_access uba WHERE uba.user_id = users.id AND uba.branch_id = '${bId}'))` : '';

  const row = await scalar(`SELECT
    (SELECT COUNT(*) FROM books WHERE tenant_id=$1 ${bId ? `AND EXISTS (SELECT 1 FROM book_copies bc WHERE bc.book_id = books.id AND bc.branch_id = '${bId}')` : ''}) AS "totalBooks",
    (SELECT COUNT(*) FROM users WHERE tenant_id=$1 AND role='member' ${bFilterU}) AS "totalMembers",
    (SELECT COUNT(*) FROM users WHERE tenant_id=$1 AND role='member' ${bFilterU} AND EXISTS (SELECT 1 FROM circulation_records cr WHERE cr.tenant_id=$1 AND cr.member_id=users.id AND cr.status IN ('issued','overdue') ${bFilterCr})) AS "activeMembers",
    (SELECT COUNT(*) FROM book_copies WHERE tenant_id=$1 AND status='issued' ${bFilter}) AS "booksIssued",
    (SELECT COUNT(*) FROM circulation_records WHERE tenant_id=$1 AND status IN ('issued','overdue') AND due_date<CURRENT_DATE ${bFilterCr}) AS "overdueBooks",
    (SELECT COUNT(*) FROM book_copies WHERE tenant_id=$1 AND status='available' ${bFilter}) AS "availableBooks",
    (SELECT COUNT(*) FROM reservations WHERE tenant_id=$1 AND status IN ('pending','approved') ${bId ? `AND EXISTS (SELECT 1 FROM book_copies bc_res WHERE bc_res.book_id = reservations.book_id AND bc_res.branch_id = '${bId}')` : ''}) AS reservations,
    (SELECT COALESCE(SUM(GREATEST(fine_amount-fine_paid,0)),0) FROM circulation_records WHERE tenant_id=$1 ${bFilterCr}) AS "outstandingFines",
    (SELECT COALESCE(SUM(fine_paid),0) FROM circulation_records WHERE tenant_id=$1 ${bFilterCr}) AS "collectedFines",
    (SELECT COUNT(*) FROM users WHERE tenant_id=$1 AND role IN ('tenant_admin','librarian','assistant_librarian') ${bFilterStaff}) AS "totalStaff",
    (SELECT COUNT(*) FROM branches WHERE tenant_id=$1) AS "totalBranches",
    (SELECT COUNT(*) FROM guest_visitors WHERE tenant_id=$1 ${bFilter}) AS "totalGuests",
    (SELECT COUNT(*) FROM guest_visitors WHERE tenant_id=$1 AND DATE(created_at)=CURRENT_DATE ${bFilter}) AS "newGuestsToday",
    (SELECT COUNT(*) FROM guest_visits WHERE tenant_id=$1 AND DATE(check_in_time)=CURRENT_DATE ${bFilter}) AS "todayVisits",
    (SELECT COUNT(*) FROM guest_requests WHERE tenant_id=$1 AND status IN ('new','pending','under_review') ${bFilter}) AS "pendingGuestRequests",
    (SELECT COUNT(*) FROM guest_enquiries WHERE tenant_id=$1 AND status IN ('new','assigned','in_progress') ${bFilter}) AS "openGuestEnquiries",
    (SELECT COUNT(*) FROM purchase_orders WHERE tenant_id=$1 AND status='pending_approval' ${bFilter}) AS "pendingPurchaseOrders",
    (SELECT COALESCE(SUM(allocated_amount),0) FROM fiscal_budgets WHERE tenant_id=$1 AND is_active=true ${bFilter}) AS "currentBudget",
    (SELECT COALESCE(SUM(spent_amount),0) FROM fiscal_budgets WHERE tenant_id=$1 AND is_active=true ${bFilter}) AS "budgetSpent",
    (SELECT COUNT(*) FROM circulation_events WHERE tenant_id=$1 AND created_at::date=CURRENT_DATE ${bId ? `AND EXISTS (SELECT 1 FROM circulation_records cr_ev WHERE cr_ev.id = circulation_events.circulation_id AND cr_ev.branch_id = '${bId}')` : ''}) AS "todayTransactions",
    (SELECT COUNT(*) FROM book_copies WHERE tenant_id=$1 ${bFilter}) AS "totalCopies",
    (SELECT COUNT(*) FROM book_transfers WHERE tenant_id=$1 AND status IN ('requested', 'in_transit') ${bId ? `AND (from_branch_id = '${bId}' OR to_branch_id = '${bId}')` : ''}) AS "pendingTransfers",
    (SELECT COUNT(*) FROM book_transfers WHERE tenant_id=$1 ${bId ? `AND (from_branch_id = '${bId}' OR to_branch_id = '${bId}')` : ''}) AS "totalTransfers"`, [tenantId]);

  if (!row) return {};
  return {
    totalBooks: parseInt(row.totalBooks, 10) || 0,
    totalCopies: parseInt(row.totalCopies, 10) || 0,
    totalMembers: parseInt(row.totalMembers, 10) || 0,
    members: parseInt(row.totalMembers, 10) || 0,
    activeMembers: parseInt(row.activeMembers, 10) || 0,
    booksIssued: parseInt(row.booksIssued, 10) || 0,
    activeLoans: parseInt(row.booksIssued, 10) || 0,
    overdueBooks: parseInt(row.overdueBooks, 10) || 0,
    availableBooks: parseInt(row.availableBooks, 10) || 0,
    reservations: parseInt(row.reservations, 10) || 0,
    outstandingFines: parseFloat(row.outstandingFines) || 0,
    collectedFines: parseFloat(row.collectedFines) || 0,
    totalStaff: parseInt(row.totalStaff, 10) || 0,
    totalBranches: parseInt(row.totalBranches, 10) || 0,
    totalGuests: parseInt(row.totalGuests, 10) || 0,
    newGuestsToday: parseInt(row.newGuestsToday, 10) || 0,
    todayVisits: parseInt(row.todayVisits, 10) || 0,
    pendingGuestRequests: parseInt(row.pendingGuestRequests, 10) || 0,
    openGuestEnquiries: parseInt(row.openGuestEnquiries, 10) || 0,
    pendingPurchaseOrders: parseInt(row.pendingPurchaseOrders, 10) || 0,
    currentBudget: parseFloat(row.currentBudget) || 0,
    budgetSpent: parseFloat(row.budgetSpent) || 0,
    todayTransactions: parseInt(row.todayTransactions, 10) || 0,
    pendingTransfers: parseInt(row.pendingTransfers, 10) || 0,
    totalTransfers: parseInt(row.totalTransfers, 10) || 0
  };
}

async function activity(tenantId, days = 30) {
  const result = await pool.query(`WITH dates AS (SELECT generate_series(CURRENT_DATE - ($2::int - 1), CURRENT_DATE, '1 day')::date AS day), events AS (
    SELECT created_at::date AS day, event_type, COUNT(*) AS count FROM circulation_events WHERE tenant_id=$1 AND created_at >= CURRENT_DATE - ($2::int - 1) GROUP BY 1,2
  ), reservation_events AS (SELECT created_at::date AS day, COUNT(*) AS count FROM reservations WHERE tenant_id=$1 AND created_at >= CURRENT_DATE - ($2::int - 1) GROUP BY 1)
  SELECT dates.day, COALESCE(SUM(events.count) FILTER (WHERE event_type='issue'),0) AS issued, COALESCE(SUM(events.count) FILTER (WHERE event_type='return'),0) AS returned, COALESCE(SUM(events.count) FILTER (WHERE event_type='renew'),0) AS renewed, COALESCE(MAX(reservation_events.count),0) AS reservations
  FROM dates LEFT JOIN events ON events.day=dates.day LEFT JOIN reservation_events ON reservation_events.day=dates.day GROUP BY dates.day ORDER BY dates.day`, [tenantId, days]);
  return result.rows;
}

async function tenantDetails(tenantId, page = 1, limit = 10, branchId = null) {
  const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
  const bId = isUuid ? branchId : null;
  const bFilterBc = bId ? `AND bc.branch_id = '${bId}'` : '';
  const bFilterBcPlain = bId ? `AND branch_id = '${bId}'` : '';
  const bFilterCr = bId ? `AND cr.branch_id = '${bId}'` : '';
  const bFilterCrPlain = bId ? `AND branch_id = '${bId}'` : '';
  const bFilterU = bId ? `AND (users.branch_id = '${bId}' OR EXISTS (SELECT 1 FROM user_branch_access uba WHERE uba.user_id = users.id AND uba.branch_id = '${bId}'))` : '';
  const bFilterUStaff = bId ? `AND (u.branch_id = '${bId}' OR EXISTS (SELECT 1 FROM user_branch_access uba WHERE uba.user_id = u.id AND uba.branch_id = '${bId}'))` : '';

  const offset = (page - 1) * limit;
  const [
    circulation, overdue, popular, memberSummary, activeMembers, statuses,
    lowStock, categories, staffSummary, staffActivity, subscription,
    notifications, transactions, branchPerformance, procurementSummary, securityEvents
  ] = await Promise.all([
    pool.query(`SELECT status, COUNT(*)::int count FROM book_copies WHERE tenant_id=$1 ${bFilterBcPlain} GROUP BY status`, [tenantId]),
    scalar(`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE due_date < CURRENT_DATE-7)::int AS "sevenPlus", COALESCE(SUM(GREATEST(fine_amount-fine_paid,0)),0) AS outstanding, COALESCE(SUM(fine_paid),0) AS collected, COUNT(DISTINCT member_id)::int AS "membersWithOverdues" FROM circulation_records WHERE tenant_id=$1 AND status IN ('issued','overdue') AND due_date<CURRENT_DATE ${bFilterCrPlain}`, [tenantId]),
    pool.query(`SELECT b.id, b.title AS book, b.category, COUNT(cr.id)::int AS "issueCount", COUNT(bc.id) FILTER (WHERE bc.status='available')::int AS "availableCopies" FROM books b LEFT JOIN circulation_records cr ON cr.copy_id IN (SELECT bc_in.id FROM book_copies bc_in WHERE bc_in.book_id=b.id AND bc_in.tenant_id=$1 ${bId ? `AND bc_in.branch_id = '${bId}'` : ''}) ${bFilterCr} LEFT JOIN book_copies bc ON bc.book_id=b.id AND bc.tenant_id=$1 ${bFilterBc} WHERE b.tenant_id=$1 GROUP BY b.id ORDER BY COUNT(cr.id) DESC, b.title ASC LIMIT 10`, [tenantId]),
    scalar(`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM circulation_records cr WHERE cr.tenant_id=$1 AND cr.member_id=users.id AND cr.status IN ('issued','overdue') ${bFilterCr}))::int AS active, COUNT(*) FILTER (WHERE NOT EXISTS (SELECT 1 FROM circulation_records cr WHERE cr.tenant_id=$1 AND cr.member_id=users.id ${bFilterCr}))::int AS inactive, COUNT(*) FILTER (WHERE created_at >= date_trunc('month',CURRENT_DATE))::int AS "newThisMonth", COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM circulation_records cr WHERE cr.tenant_id=$1 AND cr.member_id=users.id AND cr.status IN ('issued','overdue') AND cr.due_date<CURRENT_DATE ${bFilterCr}))::int AS "withOverdues" FROM users WHERE tenant_id=$1 AND role='member' ${bFilterU}`, [tenantId]),
    pool.query(`SELECT u.full_name AS member, COUNT(cr.id)::int AS transactions FROM users u JOIN circulation_records cr ON cr.member_id=u.id AND cr.tenant_id=$1 ${bFilterCr} WHERE u.tenant_id=$1 AND u.role='member' ${bFilterUStaff} GROUP BY u.id, u.full_name ORDER BY COUNT(cr.id) DESC LIMIT 5`, [tenantId]),
    pool.query(`SELECT status, COUNT(*)::int count FROM book_copies WHERE tenant_id=$1 ${bFilterBcPlain} GROUP BY status`, [tenantId]),
    scalar(`SELECT COUNT(*)::int AS "lowStockTitles" FROM (SELECT b.id FROM books b LEFT JOIN book_copies bc ON bc.book_id=b.id AND bc.tenant_id=$1 ${bFilterBc} WHERE b.tenant_id=$1 GROUP BY b.id HAVING COUNT(bc.id) FILTER (WHERE bc.status='available') <= 1) x`, [tenantId]),
    pool.query(`SELECT COALESCE(category,'Uncategorized') AS category, COUNT(*)::int count FROM books WHERE tenant_id=$1 GROUP BY 1 ORDER BY count DESC, category`, [tenantId]),
    scalar(`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE role='librarian')::int AS librarians, COUNT(*) FILTER (WHERE role='assistant_librarian')::int AS "assistantLibrarians", COUNT(*) FILTER (WHERE is_active=true)::int AS active FROM users WHERE tenant_id=$1 AND role IN ('tenant_admin','librarian','assistant_librarian') ${bFilterU}`, [tenantId]),
    pool.query(`SELECT u.full_name AS staff, u.role, COUNT(e.id)::int AS transactions FROM users u LEFT JOIN circulation_events e ON e.actor_id=u.id AND e.tenant_id=$1 WHERE u.tenant_id=$1 AND u.role IN ('tenant_admin','librarian','assistant_librarian') ${bFilterUStaff} GROUP BY u.id, u.full_name, u.role ORDER BY COUNT(e.id) DESC LIMIT 6`, [tenantId]),
    scalar(`SELECT t.subscription_tier AS plan, t.is_active AS "planStatus", t.max_books AS "bookLimit", t.max_branches AS "branchLimit", (SELECT COUNT(*)::int FROM users WHERE tenant_id=t.id AND role='member') AS members, (SELECT COUNT(*)::int FROM books WHERE tenant_id=t.id) AS books, (SELECT COUNT(*)::int FROM users WHERE tenant_id=t.id AND role IN ('tenant_admin','librarian','assistant_librarian')) AS staff, (SELECT COUNT(*)::int FROM branches WHERE tenant_id=t.id) AS branches FROM tenants t WHERE t.id=$1`, [tenantId]),
    pool.query(`SELECT type, title, detail, href FROM (SELECT 'overdue' type, 'Overdue books' title, COUNT(*)::text || ' books require attention' detail, '/tenant/circulation' href FROM circulation_records WHERE tenant_id=$1 AND status IN ('issued','overdue') AND due_date<CURRENT_DATE ${bFilterCrPlain} UNION ALL SELECT 'due_today','Books due today',COUNT(*)::text || ' books are due today','/tenant/circulation' FROM circulation_records WHERE tenant_id=$1 AND status IN ('issued','overdue') AND due_date=CURRENT_DATE ${bFilterCrPlain} UNION ALL SELECT 'reservations','Pending reservations',COUNT(*)::text || ' pending reservations','/tenant/circulation' FROM reservations WHERE tenant_id=$1 AND status='pending' ${bId ? `AND (pickup_branch_id = '${bId}' OR EXISTS (SELECT 1 FROM book_copies bc WHERE bc.book_id = reservations.book_id AND bc.branch_id = '${bId}'))` : ''} UNION ALL SELECT 'members','New members',COUNT(*)::text || ' new members this month','/tenant/members' FROM users WHERE tenant_id=$1 AND role='member' AND created_at>=date_trunc('month',CURRENT_DATE) ${bFilterU} UNION ALL SELECT 'procurement','Pending PO Approvals',COUNT(*)::text || ' purchase orders pending approval','/tenant/procurement' FROM purchase_orders WHERE tenant_id=$1 AND status='pending_approval' UNION ALL SELECT 'guest','Pending Guest Requests',COUNT(*)::text || ' guest requests pending','/tenant/guests' FROM guest_requests WHERE tenant_id=$1 AND status IN ('new','pending')) a WHERE detail NOT LIKE '0 %'`, [tenantId]),
    pool.query(`SELECT * FROM (SELECT e.created_at AS date, e.event_type AS transaction, u.full_name AS member, b.title AS book, s.full_name AS staff, 'completed' AS status FROM circulation_events e LEFT JOIN circulation_records cr ON cr.id=e.circulation_id LEFT JOIN users u ON u.id=cr.member_id LEFT JOIN users s ON s.id=e.actor_id LEFT JOIN book_copies bc ON bc.id=cr.copy_id LEFT JOIN books b ON b.id=bc.book_id WHERE e.tenant_id=$1 ${bId ? `AND cr.branch_id = '${bId}'` : ''} UNION ALL SELECT r.created_at, 'reservation', u.full_name, b.title, NULL, r.status FROM reservations r JOIN users u ON u.id=r.member_id JOIN books b ON b.id=r.book_id WHERE r.tenant_id=$1 ${bId ? `AND (r.pickup_branch_id = '${bId}' OR EXISTS (SELECT 1 FROM book_copies bc WHERE bc.book_id = r.book_id AND bc.branch_id = '${bId}'))` : ''} UNION ALL SELECT g.created_at, 'guest_register', g.full_name, g.guest_code, NULL, g.status FROM guest_visitors g WHERE g.tenant_id=$1 ${bId ? `AND g.branch_id = '${bId}'` : ''}) x ORDER BY date DESC LIMIT $2 OFFSET $3`, [tenantId, limit, offset]),
    pool.query(`SELECT b.id, b.name, b.code, b.city, (SELECT COUNT(*)::int FROM book_copies bc WHERE bc.branch_id=b.id) AS books, (SELECT COUNT(*)::int FROM users u WHERE u.branch_id=b.id AND u.role='member') AS members, (SELECT COUNT(*)::int FROM circulation_records cr JOIN book_copies bc ON bc.id=cr.copy_id WHERE bc.branch_id=b.id AND cr.status IN ('issued','overdue')) AS active_loans, (SELECT COUNT(*)::int FROM guest_visitors gv WHERE gv.branch_id=b.id) AS guests FROM branches b WHERE b.tenant_id=$1 ORDER BY b.name LIMIT 8`, [tenantId]),
    pool.query(`SELECT status, COUNT(*)::int AS count, COALESCE(SUM(total_amount),0) AS amount FROM purchase_orders WHERE tenant_id=$1 GROUP BY status`, [tenantId]),
    pool.query(`SELECT id, action, resource_type, timestamp AS created_at, details FROM audit_logs WHERE tenant_id=$1 ORDER BY timestamp DESC LIMIT 6`, [tenantId])
  ]);

  return {
    circulation: circulation.rows,
    overdue,
    popular: popular.rows,
    members: { summary: memberSummary, active: activeMembers.rows },
    inventory: { statuses: statuses.rows, lowStockTitles: lowStock?.lowStockTitles || 0 },
    categories: categories.rows,
    staff: { summary: staffSummary, activity: staffActivity.rows },
    subscription,
    notifications: notifications.rows,
    transactions: transactions.rows,
    branches: branchPerformance.rows,
    procurement: procurementSummary.rows,
    security: securityEvents.rows,
    page,
    limit
  };
}

async function memberDashboard(tenantId, userId) {
  const [summary, history] = await Promise.all([
    scalar(`SELECT (SELECT COUNT(*) FROM circulation_records WHERE tenant_id=$1 AND member_id=$2 AND status IN ('issued','overdue')) AS "borrowedBooks", (SELECT COUNT(*) FROM circulation_records WHERE tenant_id=$1 AND member_id=$2 AND status IN ('issued','overdue') AND due_date BETWEEN CURRENT_DATE AND CURRENT_DATE+INTERVAL '3 days') AS "dueSoon", (SELECT COUNT(*) FROM circulation_records WHERE tenant_id=$1 AND member_id=$2 AND status IN ('issued','overdue') AND due_date<CURRENT_DATE) AS overdue, (SELECT COUNT(*) FROM reservations WHERE tenant_id=$1 AND member_id=$2 AND status='pending') AS reservations, (SELECT COALESCE(SUM(GREATEST(fine_amount-fine_paid,0)),0) FROM circulation_records WHERE tenant_id=$1 AND member_id=$2) AS "outstandingFine", (SELECT wallet_balance FROM users WHERE id=$2 AND tenant_id=$1) AS "walletBalance"`, [tenantId, userId]),
    pool.query(`SELECT cr.id,b.title,cr.due_date AS "dueDate",cr.status FROM circulation_records cr JOIN book_copies bc ON bc.id=cr.copy_id JOIN books b ON b.id=bc.book_id WHERE cr.tenant_id=$1 AND cr.member_id=$2 ORDER BY cr.issued_at DESC LIMIT 20`, [tenantId, userId])
  ]);
  return { summary, history: history.rows };
}

async function platformDashboard() {
  return scalar(`SELECT (SELECT COUNT(*) FROM tenants) AS "totalTenants", (SELECT COUNT(*) FROM tenants WHERE is_active) AS "activeTenants", (SELECT COUNT(*) FROM users) AS "totalUsers", (SELECT COUNT(*) FROM books) AS "totalBooks", json_agg(json_build_object('plan',subscription_tier,'count',count) ORDER BY subscription_tier) AS "subscriptionDistribution" FROM (SELECT subscription_tier,COUNT(*) count FROM tenants GROUP BY subscription_tier) x`);
}

module.exports = { tenantOverview, activity, tenantDetails, memberDashboard, platformDashboard };
