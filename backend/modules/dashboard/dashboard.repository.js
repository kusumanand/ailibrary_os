const pool = require('../../db/pool');

const scalar = async (sql, params) => (await pool.query(sql, params)).rows[0];

async function tenantOverview(tenantId, branchId = null) {
  const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
  const bId = isUuid ? branchId : null;
  const bFilterPlain = bId ? `AND (branch_id = '${bId}' OR branch_id IS NULL)` : '';
  const bFilterBc = bId ? `AND bc.branch_id = '${bId}'` : '';
  const bFilterCr = bId ? `AND cr.branch_id = '${bId}'` : '';
  const bFilterU = bId ? `AND (u.branch_id = '${bId}' OR u.branch_id IS NULL OR EXISTS (SELECT 1 FROM user_branch_access uba WHERE uba.user_id = u.id AND uba.branch_id = '${bId}'))` : '';

  const row = await scalar(`SELECT
    (SELECT COUNT(*) FROM books b WHERE b.tenant_id=$1 AND b.is_active = true ${bId ? `AND EXISTS (SELECT 1 FROM book_copies bc WHERE bc.book_id = b.id AND bc.branch_id = '${bId}')` : ''}) AS "totalBooks",
    (SELECT COUNT(*) FROM users u WHERE u.tenant_id=$1 AND u.role='member' ${bFilterU}) AS "totalMembers",
    (SELECT COUNT(*) FROM users u WHERE u.tenant_id=$1 AND u.role='member' ${bFilterU} AND EXISTS (SELECT 1 FROM circulation_records cr WHERE cr.tenant_id=$1 AND cr.member_id=u.id AND cr.status IN ('issued','overdue') ${bFilterCr})) AS "activeMembers",
    (SELECT COUNT(*) FROM users u WHERE u.tenant_id=$1 AND u.role='member' ${bFilterU} AND ((u.membership_expiry IS NOT NULL AND u.membership_expiry < CURRENT_DATE) OR u.is_active = false)) AS "expiredMembers",
    (SELECT COUNT(*) FROM book_copies bc JOIN books b ON b.id = bc.book_id WHERE bc.tenant_id=$1 AND b.is_active = true AND bc.status='issued' ${bFilterBc}) AS "booksIssued",
    (SELECT COUNT(*) FROM circulation_records cr JOIN book_copies bc ON bc.id = cr.copy_id JOIN books b ON b.id = bc.book_id WHERE cr.tenant_id=$1 AND b.is_active = true AND cr.status IN ('issued','overdue') AND cr.due_date<CURRENT_DATE ${bFilterCr}) AS "overdueBooks",
    (SELECT COUNT(*) FROM book_copies bc JOIN books b ON b.id = bc.book_id WHERE bc.tenant_id=$1 AND b.is_active = true AND bc.status='available' ${bFilterBc}) AS "availableBooks",
    (SELECT COUNT(*) FROM reservations r WHERE r.tenant_id=$1 AND r.status IN ('pending','approved','ready') ${bId ? `AND (r.pickup_branch_id = '${bId}' OR EXISTS (SELECT 1 FROM book_copies bc_res WHERE bc_res.book_id = r.book_id AND bc_res.branch_id = '${bId}'))` : ''}) AS reservations,
    (SELECT COALESCE(SUM(GREATEST(cr.fine_amount-cr.fine_paid,0)),0) FROM circulation_records cr WHERE cr.tenant_id=$1 ${bFilterCr}) AS "outstandingFines",
    (SELECT COALESCE(SUM(cr.fine_paid),0) FROM circulation_records cr WHERE cr.tenant_id=$1 ${bFilterCr}) AS "collectedFines",
    (SELECT COALESCE(SUM(mp.monthly_fee),0) FROM users u JOIN membership_plans mp ON mp.id = u.membership_plan_id WHERE u.tenant_id=$1 ${bFilterU}) AS "membershipRevenue",
    (SELECT COUNT(*) FROM users u WHERE u.tenant_id=$1 AND u.role IN ('tenant_admin','librarian','assistant_librarian') ${bFilterU}) AS "totalStaff",
    (SELECT COUNT(*) FROM branches WHERE tenant_id=$1) AS "totalBranches",
    (SELECT COUNT(*) FROM guest_visitors gv WHERE gv.tenant_id=$1 ${bId ? `AND gv.branch_id = '${bId}'` : ''}) AS "totalGuests",
    (SELECT COUNT(*) FROM guest_visitors gv WHERE gv.tenant_id=$1 AND DATE(gv.created_at)=CURRENT_DATE ${bId ? `AND gv.branch_id = '${bId}'` : ''}) AS "newGuestsToday",
    (SELECT COUNT(*) FROM guest_visits gvt WHERE gvt.tenant_id=$1 AND DATE(gvt.check_in_time)=CURRENT_DATE ${bId ? `AND gvt.branch_id = '${bId}'` : ''}) AS "todayVisits",
    (SELECT COUNT(*) FROM guest_requests gr WHERE gr.tenant_id=$1 AND gr.status IN ('new','pending','under_review') ${bId ? `AND gr.branch_id = '${bId}'` : ''}) AS "pendingGuestRequests",
    (SELECT COUNT(*) FROM guest_enquiries ge WHERE ge.tenant_id=$1 AND ge.status IN ('new','assigned','in_progress') ${bId ? `AND ge.branch_id = '${bId}'` : ''}) AS "openGuestEnquiries",
    (SELECT COUNT(*) FROM erp_vendors WHERE tenant_id=$1) AS "activeVendors",
    (SELECT COUNT(*) FROM purchase_orders po WHERE po.tenant_id=$1 AND po.status='pending_approval' ${bId ? `AND po.branch_id = '${bId}'` : ''}) AS "pendingPurchaseOrders",
    (SELECT COUNT(*) FROM purchase_orders po WHERE po.tenant_id=$1 AND po.status='approved' ${bId ? `AND po.branch_id = '${bId}'` : ''}) AS "approvedPurchaseOrders",
    (SELECT COALESCE(SUM(fb.allocated_amount),0) FROM fiscal_budgets fb WHERE fb.tenant_id=$1 AND fb.is_active=true ${bId ? `AND fb.branch_id = '${bId}'` : ''}) AS "currentBudget",
    (SELECT COALESCE(SUM(fb.spent_amount),0) FROM fiscal_budgets fb WHERE fb.tenant_id=$1 AND fb.is_active=true ${bId ? `AND fb.branch_id = '${bId}'` : ''}) AS "budgetSpent",
    (SELECT COUNT(*) FROM circulation_events WHERE tenant_id=$1 AND created_at::date=CURRENT_DATE ${bId ? `AND EXISTS (SELECT 1 FROM circulation_records cr_ev WHERE cr_ev.id = circulation_events.circulation_id AND cr_ev.branch_id = '${bId}')` : ''}) AS "todayTransactions",
    (SELECT COUNT(*) FROM circulation_records cr WHERE cr.tenant_id=$1 AND cr.issued_at::date=CURRENT_DATE ${bFilterCr}) AS "booksIssuedToday",
    (SELECT COUNT(*) FROM circulation_records cr WHERE cr.tenant_id=$1 AND cr.returned_at::date=CURRENT_DATE ${bFilterCr}) AS "booksReturnedToday",
    (SELECT COUNT(*) FROM users u WHERE u.tenant_id=$1 AND u.role='member' AND u.created_at::date=CURRENT_DATE ${bFilterU}) AS "newMembersToday",
    (SELECT COUNT(*) FROM users u WHERE u.tenant_id=$1 AND u.role='member' AND u.created_at >= date_trunc('month',CURRENT_DATE) ${bFilterU}) AS "newMembersThisMonth",
    (SELECT COUNT(*) FROM book_copies bc JOIN books b ON b.id = bc.book_id WHERE bc.tenant_id=$1 AND b.is_active = true AND bc.status != 'withdrawn' ${bFilterBc}) AS "totalCopies",
    (SELECT COUNT(*) FROM book_copies bc JOIN books b ON b.id = bc.book_id WHERE bc.tenant_id=$1 AND b.is_active = true AND bc.status='reserved' ${bFilterBc}) AS "reservedCopies",
    (SELECT COUNT(*) FROM book_copies bc JOIN books b ON b.id = bc.book_id WHERE bc.tenant_id=$1 AND b.is_active = true AND bc.status IN ('lost','damaged') ${bFilterBc}) AS "lostDamagedCopies",
    (SELECT COUNT(*) FROM book_transfers WHERE tenant_id=$1 AND status IN ('requested', 'in_transit') ${bId ? `AND (from_branch_id = '${bId}' OR to_branch_id = '${bId}')` : ''}) AS "pendingTransfers",
    (SELECT COUNT(*) FROM book_transfers WHERE tenant_id=$1 ${bId ? `AND (from_branch_id = '${bId}' OR to_branch_id = '${bId}')` : ''}) AS "totalTransfers"`, [tenantId]);

  if (!row) return {};
  const currentBudget = parseFloat(row.currentBudget) || 0;
  const budgetSpent = parseFloat(row.budgetSpent) || 0;
  const collectedFines = parseFloat(row.collectedFines) || 0;
  const membershipRevenue = parseFloat(row.membershipRevenue) || 0;
  const totalRevenue = collectedFines + membershipRevenue;

  return {
    totalBooks: parseInt(row.totalBooks, 10) || 0,
    totalCopies: parseInt(row.totalCopies, 10) || 0,
    totalMembers: parseInt(row.totalMembers, 10) || 0,
    members: parseInt(row.totalMembers, 10) || 0,
    activeMembers: parseInt(row.activeMembers, 10) || 0,
    newMembersToday: parseInt(row.newMembersToday, 10) || 0,
    newMembersThisMonth: parseInt(row.newMembersThisMonth, 10) || 0,
    expiredMembers: parseInt(row.expiredMembers, 10) || 0,
    booksIssued: parseInt(row.booksIssued, 10) || 0,
    activeLoans: parseInt(row.booksIssued, 10) || 0,
    booksIssuedToday: parseInt(row.booksIssuedToday, 10) || 0,
    booksReturnedToday: parseInt(row.booksReturnedToday, 10) || 0,
    overdueBooks: parseInt(row.overdueBooks, 10) || 0,
    availableBooks: parseInt(row.availableBooks, 10) || 0,
    availableCopies: parseInt(row.availableBooks, 10) || 0,
    reservedCopies: parseInt(row.reservedCopies, 10) || 0,
    lostDamagedCopies: parseInt(row.lostDamagedCopies, 10) || 0,
    reservations: parseInt(row.reservations, 10) || 0,
    outstandingFines: parseFloat(row.outstandingFines) || 0,
    collectedFines: collectedFines,
    membershipRevenue: membershipRevenue,
    totalRevenue: totalRevenue,
    revenue: totalRevenue,
    totalStaff: parseInt(row.totalStaff, 10) || 0,
    totalBranches: parseInt(row.totalBranches, 10) || 0,
    totalGuests: parseInt(row.totalGuests, 10) || 0,
    newGuestsToday: parseInt(row.newGuestsToday, 10) || 0,
    todayVisits: parseInt(row.todayVisits, 10) || 0,
    pendingGuestRequests: parseInt(row.pendingGuestRequests, 10) || 0,
    openGuestEnquiries: parseInt(row.openGuestEnquiries, 10) || 0,
    activeVendors: parseInt(row.activeVendors, 10) || 0,
    pendingPurchaseOrders: parseInt(row.pendingPurchaseOrders, 10) || 0,
    approvedPurchaseOrders: parseInt(row.approvedPurchaseOrders, 10) || 0,
    currentBudget: currentBudget,
    budgetSpent: budgetSpent,
    budgetRemaining: Math.max(0, currentBudget - budgetSpent),
    todayTransactions: parseInt(row.todayTransactions, 10) || 0,
    pendingTransfers: parseInt(row.pendingTransfers, 10) || 0,
    totalTransfers: parseInt(row.totalTransfers, 10) || 0
  };
}

async function activity(tenantId, days = 30, branchId = null) {
  const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
  const bId = isUuid ? branchId : null;
  const bFilterEv = bId ? `AND EXISTS (SELECT 1 FROM circulation_records cr_ev WHERE cr_ev.id = circulation_events.circulation_id AND cr_ev.branch_id = '${bId}')` : '';
  const bFilterRes = bId ? `AND (reservations.pickup_branch_id = '${bId}' OR EXISTS (SELECT 1 FROM book_copies bc_res WHERE bc_res.book_id = reservations.book_id AND bc_res.branch_id = '${bId}'))` : '';

  const result = await pool.query(`WITH dates AS (SELECT generate_series(CURRENT_DATE - ($2::int - 1), CURRENT_DATE, '1 day')::date AS day), events AS (
    SELECT created_at::date AS day, event_type, COUNT(*) AS count FROM circulation_events WHERE tenant_id=$1 ${bFilterEv} AND created_at >= CURRENT_DATE - ($2::int - 1) GROUP BY 1,2
  ), reservation_events AS (SELECT created_at::date AS day, COUNT(*) AS count FROM reservations WHERE tenant_id=$1 ${bFilterRes} AND created_at >= CURRENT_DATE - ($2::int - 1) GROUP BY 1)
  SELECT dates.day, COALESCE(SUM(events.count) FILTER (WHERE event_type='issue'),0) AS issued, COALESCE(SUM(events.count) FILTER (WHERE event_type='return'),0) AS returned, COALESCE(SUM(events.count) FILTER (WHERE event_type='renew'),0) AS renewed, COALESCE(MAX(reservation_events.count),0) AS reservations
  FROM dates LEFT JOIN events ON events.day=dates.day LEFT JOIN reservation_events ON reservation_events.day=dates.day GROUP BY dates.day ORDER BY dates.day`, [tenantId, days]);
  return result.rows;
}

async function tenantDetails(tenantId, page = 1, limit = 10, branchId = null) {
  const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
  const bId = isUuid ? branchId : null;
  const bFilterBc = bId ? `AND bc.branch_id = '${bId}'` : '';
  const bFilterCr = bId ? `AND cr.branch_id = '${bId}'` : '';
  const bFilterU = bId ? `AND (u.branch_id = '${bId}' OR u.branch_id IS NULL OR EXISTS (SELECT 1 FROM user_branch_access uba WHERE uba.user_id = u.id AND uba.branch_id = '${bId}'))` : '';

  const offset = (page - 1) * limit;
  const [
    circulation, overdue, popular, memberSummary, activeMembers, recentMembers, statuses,
    lowStock, categories, staffSummary, staffActivity, subscription,
    notifications, transactions, branchPerformance, procurementSummary, securityEvents, financeSummary,
    dueTodayResult, overdueListResult, todayOperationsResult, reservationsQueueResult
  ] = await Promise.all([
    pool.query(`SELECT bc.status, COUNT(*)::int count FROM book_copies bc JOIN books b ON b.id = bc.book_id WHERE bc.tenant_id=$1 AND b.is_active = true ${bFilterBc} GROUP BY bc.status`, [tenantId]),
    scalar(`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE due_date < CURRENT_DATE-7)::int AS "sevenPlus", COALESCE(SUM(GREATEST(fine_amount-fine_paid,0)),0) AS outstanding, COALESCE(SUM(fine_paid),0) AS collected, COUNT(DISTINCT member_id)::int AS "membersWithOverdues" FROM circulation_records cr WHERE cr.tenant_id=$1 AND cr.status IN ('issued','overdue') AND cr.due_date<CURRENT_DATE ${bFilterCr}`, [tenantId]),
    pool.query(`SELECT b.id, b.title AS book, b.author, b.category, COUNT(cr.id)::int AS "issueCount", COUNT(bc.id) FILTER (WHERE bc.status='available')::int AS "availableCopies", COUNT(bc.id)::int AS "totalCopies" FROM books b LEFT JOIN circulation_records cr ON cr.copy_id IN (SELECT bc_in.id FROM book_copies bc_in WHERE bc_in.book_id=b.id AND bc_in.tenant_id=$1 ${bId ? `AND bc_in.branch_id = '${bId}'` : ''}) ${bFilterCr} LEFT JOIN book_copies bc ON bc.book_id=b.id AND bc.tenant_id=$1 ${bFilterBc} WHERE b.tenant_id=$1 AND b.is_active = true GROUP BY b.id, b.title, b.author, b.category ORDER BY COUNT(cr.id) DESC, b.title ASC LIMIT 10`, [tenantId]),
    scalar(`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM circulation_records cr WHERE cr.tenant_id=$1 AND cr.member_id=u.id AND cr.status IN ('issued','overdue') ${bFilterCr}))::int AS active, COUNT(*) FILTER (WHERE NOT EXISTS (SELECT 1 FROM circulation_records cr WHERE cr.tenant_id=$1 AND cr.member_id=u.id ${bFilterCr}))::int AS inactive, COUNT(*) FILTER (WHERE (u.membership_expiry IS NOT NULL AND u.membership_expiry < CURRENT_DATE) OR u.is_active = false)::int AS expired, COUNT(*) FILTER (WHERE u.created_at >= date_trunc('month',CURRENT_DATE))::int AS "newThisMonth", COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM circulation_records cr WHERE cr.tenant_id=$1 AND cr.member_id=u.id AND cr.status IN ('issued','overdue') AND cr.due_date<CURRENT_DATE ${bFilterCr}))::int AS "withOverdues" FROM users u WHERE u.tenant_id=$1 AND u.role='member' ${bFilterU}`, [tenantId]),
    pool.query(`SELECT u.full_name AS member, COUNT(cr.id)::int AS transactions FROM users u JOIN circulation_records cr ON cr.member_id=u.id AND cr.tenant_id=$1 ${bFilterCr} WHERE u.tenant_id=$1 AND u.role='member' ${bFilterU} GROUP BY u.id, u.full_name ORDER BY COUNT(cr.id) DESC LIMIT 5`, [tenantId]),
    pool.query(`SELECT u.id, u.full_name AS name, u.email, COALESCE(u.qr_code_id, 'MEM-' || SUBSTRING(u.id::text, 1, 6)) AS "membershipId", COALESCE(mp.name, 'Standard Plan') AS plan, u.created_at AS "joinedDate", CASE WHEN u.membership_expiry IS NOT NULL AND u.membership_expiry < CURRENT_DATE THEN 'expired' WHEN u.is_active THEN 'active' ELSE 'inactive' END AS status FROM users u LEFT JOIN membership_plans mp ON mp.id = u.membership_plan_id WHERE u.tenant_id=$1 AND u.role='member' ${bFilterU} ORDER BY u.created_at DESC LIMIT 6`, [tenantId]),
    pool.query(`SELECT bc.status, COUNT(*)::int count FROM book_copies bc JOIN books b ON b.id = bc.book_id WHERE bc.tenant_id=$1 AND b.is_active = true ${bFilterBc} GROUP BY bc.status`, [tenantId]),
    scalar(`SELECT COUNT(*)::int AS "lowStockTitles" FROM (SELECT b.id FROM books b LEFT JOIN book_copies bc ON bc.book_id=b.id AND bc.tenant_id=$1 ${bFilterBc} WHERE b.tenant_id=$1 AND b.is_active = true GROUP BY b.id HAVING COUNT(bc.id) FILTER (WHERE bc.status='available') <= 1) x`, [tenantId]),
    pool.query(`SELECT COALESCE(category,'Uncategorized') AS category, COUNT(*)::int count FROM books WHERE tenant_id=$1 AND is_active = true ${bId ? `AND EXISTS (SELECT 1 FROM book_copies bc WHERE bc.book_id = books.id AND bc.branch_id = '${bId}')` : ''} GROUP BY 1 ORDER BY count DESC, category`, [tenantId]),
    scalar(`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE role='librarian')::int AS librarians, COUNT(*) FILTER (WHERE role='assistant_librarian')::int AS "assistantLibrarians", COUNT(*) FILTER (WHERE role='tenant_admin')::int AS "tenantAdmins", COUNT(*) FILTER (WHERE is_active=true)::int AS active, COUNT(*) FILTER (WHERE is_active=false)::int AS inactive FROM users u WHERE u.tenant_id=$1 AND u.role IN ('tenant_admin','librarian','assistant_librarian') ${bFilterU}`, [tenantId]),
    pool.query(`SELECT u.full_name AS staff, u.role, COUNT(e.id)::int AS transactions FROM users u LEFT JOIN circulation_events e ON e.actor_id=u.id AND e.tenant_id=$1 WHERE u.tenant_id=$1 AND u.role IN ('tenant_admin','librarian','assistant_librarian') ${bFilterU} GROUP BY u.id, u.full_name, u.role ORDER BY COUNT(e.id) DESC LIMIT 6`, [tenantId]),
    scalar(`SELECT t.subscription_tier AS plan, t.is_active AS "planStatus", t.max_books AS "bookLimit", t.max_branches AS "branchLimit", (SELECT COUNT(*)::int FROM users WHERE tenant_id=t.id AND role='member') AS members, (SELECT COUNT(*)::int FROM books WHERE tenant_id=t.id AND is_active = true) AS books, (SELECT COUNT(*)::int FROM users WHERE tenant_id=t.id AND role IN ('tenant_admin','librarian','assistant_librarian')) AS staff, (SELECT COUNT(*)::int FROM branches WHERE tenant_id=t.id) AS branches FROM tenants t WHERE t.id=$1`, [tenantId]),
    pool.query(`SELECT type, title, detail, href FROM (
      SELECT 'overdue' AS type, 'Overdue books' AS title, COUNT(*)::text || ' books require attention' AS detail, '/tenant/circulation' AS href FROM circulation_records cr WHERE cr.tenant_id=$1 AND cr.status IN ('issued','overdue') AND cr.due_date<CURRENT_DATE ${bFilterCr}
      UNION ALL
      SELECT 'due_today' AS type, 'Books due today' AS title, COUNT(*)::text || ' books are due today' AS detail, '/tenant/circulation' AS href FROM circulation_records cr WHERE cr.tenant_id=$1 AND cr.status IN ('issued','overdue') AND cr.due_date=CURRENT_DATE ${bFilterCr}
      UNION ALL
      SELECT 'reservations' AS type, 'Pending reservations' AS title, COUNT(*)::text || ' pending reservations' AS detail, '/tenant/circulation' AS href FROM reservations r WHERE r.tenant_id=$1 AND r.status='pending' ${bId ? `AND (r.pickup_branch_id = '${bId}' OR EXISTS (SELECT 1 FROM book_copies bc WHERE bc.book_id = r.book_id AND bc.branch_id = '${bId}'))` : ''}
      UNION ALL
      SELECT 'expired_members' AS type, 'Expired memberships' AS title, COUNT(*)::text || ' memberships expired' AS detail, '/tenant/members' AS href FROM users u WHERE u.tenant_id=$1 AND u.role='member' AND ((u.membership_expiry IS NOT NULL AND u.membership_expiry < CURRENT_DATE) OR u.is_active = false) ${bFilterU}
      UNION ALL
      SELECT 'lost_damaged' AS type, 'Lost / Damaged copies' AS title, COUNT(*)::text || ' copies flagged' AS detail, '/tenant/books' AS href FROM book_copies bc WHERE bc.tenant_id=$1 AND bc.status IN ('lost','damaged') ${bFilterBc}
      UNION ALL
      SELECT 'procurement' AS type, 'Pending PO Approvals' AS title, COUNT(*)::text || ' purchase orders pending approval' AS detail, '/tenant/procurement' AS href FROM purchase_orders po WHERE po.tenant_id=$1 AND po.status='pending_approval' ${bId ? `AND po.branch_id = '${bId}'` : ''}
      UNION ALL
      SELECT 'finance_alert' AS type, 'Outstanding Fines' AS title, '₹' || COALESCE(SUM(GREATEST(cr.fine_amount-cr.fine_paid,0)),0)::text || ' uncollected fines' AS detail, '/tenant/circulation' AS href FROM circulation_records cr WHERE cr.tenant_id=$1 AND cr.status IN ('issued','overdue') AND cr.fine_amount > cr.fine_paid ${bFilterCr}
      UNION ALL
      SELECT 'guest' AS type, 'Pending Guest Requests' AS title, COUNT(*)::text || ' guest requests pending' AS detail, '/tenant/guests' AS href FROM guest_requests gr WHERE gr.tenant_id=$1 AND gr.status IN ('new','pending') ${bId ? `AND gr.branch_id = '${bId}'` : ''}
    ) a WHERE detail NOT LIKE '0 %' AND detail NOT LIKE '₹0 %'`, [tenantId]),
    pool.query(`SELECT * FROM (
      SELECT e.created_at AS date, e.event_type AS transaction, e.event_type AS action, 'Circulation' AS module, u.full_name AS member, b.title AS book, s.full_name AS staff, 'completed' AS status FROM circulation_events e LEFT JOIN circulation_records cr ON cr.id=e.circulation_id LEFT JOIN users u ON u.id=cr.member_id LEFT JOIN users s ON s.id=e.actor_id LEFT JOIN book_copies bc ON bc.id=cr.copy_id LEFT JOIN books b ON b.id=bc.book_id WHERE e.tenant_id=$1 ${bId ? `AND cr.branch_id = '${bId}'` : ''}
      UNION ALL
      SELECT r.created_at, 'reservation', 'Reservation Created', 'Reservations', u.full_name, b.title, NULL, r.status FROM reservations r JOIN users u ON u.id=r.member_id JOIN books b ON b.id=r.book_id WHERE r.tenant_id=$1 ${bId ? `AND (r.pickup_branch_id = '${bId}' OR EXISTS (SELECT 1 FROM book_copies bc WHERE bc.book_id = r.book_id AND bc.branch_id = '${bId}'))` : ''}
      UNION ALL
      SELECT g.created_at, 'guest_register', 'Guest Checked In', 'Guest Management', g.full_name, g.guest_code, NULL, g.status FROM guest_visitors g WHERE g.tenant_id=$1 ${bId ? `AND g.branch_id = '${bId}'` : ''}
    ) x ORDER BY date DESC LIMIT $2 OFFSET $3`, [tenantId, limit, offset]),
    pool.query(`SELECT b.id, b.name, b.code, b.city, b.address, (SELECT COUNT(*)::int FROM book_copies bc WHERE bc.branch_id=b.id) AS books, (SELECT COUNT(*)::int FROM users u WHERE u.branch_id=b.id AND u.role='member') AS members, (SELECT COUNT(*)::int FROM circulation_records cr JOIN book_copies bc ON bc.id=cr.copy_id WHERE bc.branch_id=b.id AND cr.status IN ('issued','overdue')) AS active_loans, (SELECT COUNT(*)::int FROM circulation_records cr JOIN book_copies bc ON bc.id=cr.copy_id WHERE bc.branch_id=b.id AND cr.status IN ('issued','overdue') AND cr.due_date < CURRENT_DATE) AS overdue_books, (SELECT COUNT(*)::int FROM guest_visitors gv WHERE gv.branch_id=b.id) AS guests FROM branches b WHERE b.tenant_id=$1 ${bId ? `AND b.id = '${bId}'` : ''} ORDER BY b.name LIMIT 10`, [tenantId]),
    pool.query(`SELECT status, COUNT(*)::int AS count, COALESCE(SUM(total_amount),0) AS amount FROM purchase_orders po WHERE po.tenant_id=$1 ${bId ? `AND po.branch_id = '${bId}'` : ''} GROUP BY status`, [tenantId]),
    pool.query(`SELECT id, action, resource_type, timestamp AS created_at, details FROM audit_logs WHERE tenant_id=$1 ${bId ? `AND (branch_id = '${bId}' OR branch_id IS NULL)` : ''} ORDER BY timestamp DESC LIMIT 6`, [tenantId]),
    scalar(`SELECT
      (SELECT COALESCE(SUM(cr.fine_paid),0) FROM circulation_records cr WHERE cr.tenant_id=$1 ${bFilterCr}) AS "collectedFines",
      (SELECT COALESCE(SUM(GREATEST(cr.fine_amount-cr.fine_paid,0)),0) FROM circulation_records cr WHERE cr.tenant_id=$1 ${bFilterCr}) AS "outstandingFines",
      (SELECT COALESCE(SUM(mp.monthly_fee),0) FROM users u JOIN membership_plans mp ON mp.id = u.membership_plan_id WHERE u.tenant_id=$1 ${bFilterU}) AS "membershipRevenue",
      (SELECT COALESCE(SUM(fb.allocated_amount),0) FROM fiscal_budgets fb WHERE fb.tenant_id=$1 AND fb.is_active=true ${bId ? `AND fb.branch_id = '${bId}'` : ''}) AS "fiscalBudget",
      (SELECT COALESCE(SUM(fb.spent_amount),0) FROM fiscal_budgets fb WHERE fb.tenant_id=$1 AND fb.is_active=true ${bId ? `AND fb.branch_id = '${bId}'` : ''}) AS "budgetSpent",
      (SELECT COALESCE(SUM(po.total_amount),0) FROM purchase_orders po WHERE po.tenant_id=$1 AND po.status='approved' ${bId ? `AND po.branch_id = '${bId}'` : ''}) AS "approvedExpenses",
      (SELECT COALESCE(SUM(po.total_amount),0) FROM purchase_orders po WHERE po.tenant_id=$1 AND po.status='pending_approval' ${bId ? `AND po.branch_id = '${bId}'` : ''}) AS "pendingExpenses",
      (SELECT COUNT(*) FROM erp_vendors WHERE tenant_id=$1) AS "activeVendors"`, [tenantId]),
    // 19. Due Today Loans
    pool.query(`SELECT cr.id, b.title AS "bookTitle", b.author AS "bookAuthor", bc.barcode,
                       u.full_name AS "memberName", u.id AS "memberId",
                       cr.due_date AS "dueDate", cr.status
                FROM circulation_records cr
                JOIN book_copies bc ON bc.id = cr.copy_id
                JOIN books b ON b.id = bc.book_id
                JOIN users u ON u.id = cr.member_id
                WHERE cr.tenant_id = $1 AND cr.status IN ('issued', 'overdue') AND cr.due_date = CURRENT_DATE ${bFilterCr}
                ORDER BY cr.due_date ASC LIMIT 15`, [tenantId]),
    // 20. Overdue Loans
    pool.query(`SELECT cr.id, b.title AS "bookTitle", b.author AS "bookAuthor", bc.barcode,
                       u.full_name AS "memberName", u.email AS "memberEmail", u.id AS "memberId",
                       cr.due_date AS "dueDate", (CURRENT_DATE - cr.due_date)::int AS "daysOverdue",
                       cr.fine_amount AS "fineAmount", cr.status
                FROM circulation_records cr
                JOIN book_copies bc ON bc.id = cr.copy_id
                JOIN books b ON b.id = bc.book_id
                JOIN users u ON u.id = cr.member_id
                WHERE cr.tenant_id = $1 AND cr.status IN ('issued', 'overdue') AND cr.due_date < CURRENT_DATE ${bFilterCr}
                ORDER BY cr.due_date ASC LIMIT 15`, [tenantId]),
    // 21. Today's Operations
    pool.query(`SELECT * FROM (
      SELECT e.id, e.created_at AS "timestamp", e.event_type AS "type",
             b.title AS "bookTitle", bc.barcode, u.full_name AS "memberName",
             s.full_name AS "staffName",
             'completed' AS "status"
      FROM circulation_events e
      JOIN circulation_records cr ON cr.id = e.circulation_id
      JOIN book_copies bc ON bc.id = cr.copy_id
      JOIN books b ON b.id = bc.book_id
      JOIN users u ON u.id = cr.member_id
      LEFT JOIN users s ON s.id = e.actor_id
      WHERE e.tenant_id = $1 AND e.created_at::date = CURRENT_DATE ${bId ? `AND cr.branch_id = '${bId}'` : ''}
      UNION ALL
      SELECT r.id, r.created_at AS "timestamp", 'reservation' AS "type",
             b.title AS "bookTitle", bc.barcode, u.full_name AS "memberName",
             NULL AS "staffName",
             r.status AS "status"
      FROM reservations r
      JOIN books b ON b.id = r.book_id
      JOIN users u ON u.id = r.member_id
      LEFT JOIN book_copies bc ON bc.id = r.copy_id
      WHERE r.tenant_id = $1 AND r.created_at::date = CURRENT_DATE ${bId ? `AND (r.pickup_branch_id = '${bId}' OR EXISTS (SELECT 1 FROM book_copies bc_r WHERE bc_r.book_id = r.book_id AND bc_r.branch_id = '${bId}'))` : ''}
      UNION ALL
      SELECT u.id, u.created_at AS "timestamp", 'member_register' AS "type",
             'Patron Registration' AS "bookTitle", NULL AS "barcode", u.full_name AS "memberName",
             NULL AS "staffName",
             'active' AS "status"
      FROM users u
      WHERE u.tenant_id = $1 AND u.role = 'member' AND u.created_at::date = CURRENT_DATE ${bFilterU}
    ) x ORDER BY timestamp DESC LIMIT 25`, [tenantId]),
    // 22. Reservations Queue
    pool.query(`SELECT r.id, r.status, r.created_at AS "createdAt",
                       r.pickup_branch_id AS "pickupBranchId", br.name AS "pickupBranchName",
                       bc.barcode AS "copyBarcode", b.id AS "bookId", b.title AS "bookTitle",
                       b.author AS "bookAuthor", u.id AS "memberId", u.full_name AS "memberName"
                FROM reservations r
                JOIN books b ON b.id = r.book_id
                JOIN users u ON u.id = r.member_id
                LEFT JOIN book_copies bc ON bc.id = r.copy_id
                LEFT JOIN branches br ON br.id = r.pickup_branch_id
                WHERE r.tenant_id = $1 AND r.status IN ('pending', 'approved', 'ready') ${bId ? `AND (r.pickup_branch_id = '${bId}' OR EXISTS (SELECT 1 FROM book_copies bc_r WHERE bc_r.book_id = r.book_id AND bc_r.branch_id = '${bId}'))` : ''}
                ORDER BY r.created_at DESC LIMIT 15`, [tenantId])
  ]);

  const f = financeSummary || {};
  const collectedFines = parseFloat(f.collectedFines) || 0;
  const outstandingFines = parseFloat(f.outstandingFines) || 0;
  const membershipRevenue = parseFloat(f.membershipRevenue) || 0;
  const fiscalBudget = parseFloat(f.fiscalBudget) || 0;
  const budgetSpent = parseFloat(f.budgetSpent) || 0;
  const approvedExpenses = parseFloat(f.approvedExpenses) || 0;
  const pendingExpenses = parseFloat(f.pendingExpenses) || 0;
  const activeVendors = parseInt(f.activeVendors, 10) || 0;

  return {
    circulation: circulation.rows,
    overdue,
    popular: popular.rows,
    members: { summary: memberSummary, active: activeMembers.rows, recent: recentMembers.rows },
    inventory: {
      statuses: statuses.rows,
      lowStockTitles: lowStock?.lowStockTitles || 0
    },
    categories: categories.rows,
    staff: { summary: staffSummary, activity: staffActivity.rows },
    subscription,
    finance: {
      membershipRevenue,
      collectedFines,
      outstandingFines,
      otherFees: 0,
      totalIncome: membershipRevenue + collectedFines,
      fiscalBudget,
      budgetSpent,
      budgetRemaining: Math.max(0, fiscalBudget - budgetSpent),
      approvedExpenses,
      pendingExpenses,
      pendingPayments: outstandingFines + pendingExpenses
    },
    erp: {
      activeVendors,
      pendingOrders: (procurementSummary.rows.find(r => r.status === 'pending_approval')?.count) || 0,
      approvedOrders: (procurementSummary.rows.find(r => r.status === 'approved')?.count) || 0,
      fiscalBudget,
      budgetSpent,
      budgetRemaining: Math.max(0, fiscalBudget - budgetSpent)
    },
    notifications: notifications.rows,
    transactions: transactions.rows,
    branches: branchPerformance.rows,
    procurement: procurementSummary.rows,
    security: securityEvents.rows,
    dueToday: dueTodayResult.rows,
    overdueList: overdueListResult.rows,
    todayOperations: todayOperationsResult.rows,
    reservationsQueue: reservationsQueueResult.rows,
    page,
    limit
  };
}

async function memberDashboard(tenantId, userId, branchId = null) {
  const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
  const bId = isUuid ? branchId : null;
  const bFilterCr = bId ? `AND cr.branch_id = '${bId}'` : '';
  const [summary, history, branchInfo] = await Promise.all([
    scalar(`SELECT (SELECT COUNT(*) FROM circulation_records cr WHERE cr.tenant_id=$1 AND cr.member_id=$2 AND cr.status IN ('issued','overdue') ${bFilterCr}) AS "borrowedBooks", (SELECT COUNT(*) FROM circulation_records cr WHERE cr.tenant_id=$1 AND cr.member_id=$2 AND cr.status IN ('issued','overdue') AND cr.due_date BETWEEN CURRENT_DATE AND CURRENT_DATE+INTERVAL '3 days' ${bFilterCr}) AS "dueSoon", (SELECT COUNT(*) FROM circulation_records cr WHERE cr.tenant_id=$1 AND cr.member_id=$2 AND cr.status IN ('issued','overdue') AND cr.due_date<CURRENT_DATE ${bFilterCr}) AS overdue, (SELECT COUNT(*) FROM reservations r WHERE r.tenant_id=$1 AND r.member_id=$2 AND r.status IN ('pending', 'approved', 'ready') ${bId ? `AND (r.pickup_branch_id = '${bId}' OR r.pickup_branch_id IS NULL)` : ''}) AS reservations, (SELECT COALESCE(SUM(GREATEST(cr.fine_amount-cr.fine_paid,0)),0) FROM circulation_records cr WHERE cr.tenant_id=$1 AND cr.member_id=$2 ${bFilterCr}) AS "outstandingFine", (SELECT wallet_balance FROM users WHERE id=$2 AND tenant_id=$1) AS "walletBalance"`, [tenantId, userId]),
    pool.query(`SELECT cr.id, b.title, cr.due_date AS "dueDate", cr.status, br.name AS "branchName" FROM circulation_records cr JOIN book_copies bc ON bc.id=cr.copy_id JOIN books b ON b.id=bc.book_id LEFT JOIN branches br ON br.id=cr.branch_id WHERE cr.tenant_id=$1 AND cr.member_id=$2 ${bFilterCr} ORDER BY cr.issued_at DESC LIMIT 20`, [tenantId, userId]),
    bId ? scalar(`SELECT id, name, code, address, city FROM branches WHERE id = $1 AND tenant_id = $2`, [bId, tenantId]) : null
  ]);
  return { summary, history: history.rows, assignedBranch: branchInfo || null };
}

async function platformDashboard() {
  return scalar(`SELECT (SELECT COUNT(*) FROM tenants) AS "totalTenants", (SELECT COUNT(*) FROM tenants WHERE is_active) AS "activeTenants", (SELECT COUNT(*) FROM users) AS "totalUsers", (SELECT COUNT(*) FROM books) AS "totalBooks", json_agg(json_build_object('plan',subscription_tier,'count',count) ORDER BY subscription_tier) AS "subscriptionDistribution" FROM (SELECT subscription_tier,COUNT(*) count FROM tenants GROUP BY subscription_tier) x`);
}

module.exports = { tenantOverview, activity, tenantDetails, memberDashboard, platformDashboard };
