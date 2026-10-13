const { TestSuite, apiRequest, loginUser, assert, assertEqual, assertStatus, queryDB } = require('./test_helpers');

const suite = new TestSuite('11. Security & Audit Logs Engine & Multi-Tenant Audit Trail');

let tenantAAuth = null;
let tenantBAuth = null;
let tenantAId = null;
let tenantBId = null;
let tenantABranchId = null;

suite.test('Setup: Authenticate Tenant A and Tenant B', async () => {
  tenantAAuth = await loginUser('admin.standard@demo-library.com');
  tenantBAuth = await loginUser('admin.basic@demo-library.com');

  assert(tenantAAuth.accessToken, 'Tenant A login failed');
  assert(tenantBAuth.accessToken, 'Tenant B login failed');

  tenantAId = tenantAAuth.user.tenant_id;
  tenantBId = tenantBAuth.user.tenant_id;
  tenantABranchId = tenantAAuth.user.branch_id;

  // Ensure Tenant B is on standard tier for feature access
  await queryDB("UPDATE tenants SET subscription_tier = 'standard' WHERE id = $1", [tenantBId]);
});

// Test 1: Verify Login Success and Failed Login Audit Logs
suite.test('Test 1: Authentication Events (LOGIN_SUCCESS and LOGIN_FAILED) are persisted in audit_logs', async () => {
  // Trigger a failed login
  const failRes = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: {
      email: 'admin.standard@demo-library.com',
      password: 'WrongPassword@999'
    }
  });
  assertStatus(failRes, 401);

  // Query DB directly to verify LOGIN_FAILED was recorded
  const failedAudit = await queryDB(
    `SELECT * FROM audit_logs
     WHERE action = 'LOGIN_FAILED' AND details->>'email' = 'admin.standard@demo-library.com'
     ORDER BY timestamp DESC LIMIT 1`
  );
  assert(failedAudit.rows.length > 0, 'Expected LOGIN_FAILED audit log to be created in DB');
  assertEqual(failedAudit.rows[0].module, 'authentication');
  assertEqual(failedAudit.rows[0].severity, 'HIGH');
  assertEqual(failedAudit.rows[0].status, 'failed');

  // Verify LOGIN_SUCCESS was recorded for Tenant A
  const successAudit = await queryDB(
    `SELECT * FROM audit_logs
     WHERE tenant_id = $1 AND (action = 'LOGIN_SUCCESS' OR action = 'LOGIN')
     ORDER BY timestamp DESC LIMIT 1`,
    [tenantAId]
  );
  assert(successAudit.rows.length > 0, 'Expected LOGIN_SUCCESS audit log for Tenant A');
});

// Test 2: Perform CRUD & Business Actions and Verify Audit Trail
suite.test('Test 2: CRUD & Business Actions (Book, PO, Settings) generate real audit logs', async () => {
  const timestamp = Date.now();

  // 1. Create a Book
  const bookRes = await apiRequest('/api/books', {
    method: 'POST',
    headers: tenantAAuth.headers,
    body: {
      title: `Audit Test Book ${timestamp}`,
      author: 'Security Auditor',
      isbn: `978000${timestamp.toString().slice(-7)}`,
      category: 'Technology',
      copiesTotal: 1
    }
  });
  assertStatus(bookRes, 201);

  // 2. Create a Purchase Order
  const poRes = await apiRequest('/api/erp/purchase-orders', {
    method: 'POST',
    headers: tenantAAuth.headers,
    body: {
      description: `Audit PO Order ${timestamp}`,
      totalAmount: 1000,
      expectedDeliveryDate: '2026-12-31'
    }
  });
  assertStatus(poRes, 201);

  // 3. Update Settings
  const settRes = await apiRequest('/api/settings', {
    method: 'PUT',
    headers: tenantAAuth.headers,
    body: {
      generalSettings: {
        libraryName: `Standard Library Updated ${timestamp}`
      }
    }
  });
  assertStatus(settRes, 200);

  // Verify in DB that Book, PO, and Settings events were recorded
  const bookLog = await queryDB(
    `SELECT * FROM audit_logs WHERE tenant_id = $1 AND action = 'BOOK_CREATE' ORDER BY timestamp DESC LIMIT 1`,
    [tenantAId]
  );
  assert(bookLog.rows.length > 0, 'Expected BOOK_CREATE audit log in DB');

  const poLog = await queryDB(
    `SELECT * FROM audit_logs WHERE tenant_id = $1 AND action = 'PURCHASE_ORDER_CREATE' ORDER BY timestamp DESC LIMIT 1`,
    [tenantAId]
  );
  assert(poLog.rows.length > 0, 'Expected PURCHASE_ORDER_CREATE audit log in DB');
  assertEqual(poLog.rows[0].module, 'procurement');

  const settLog = await queryDB(
    `SELECT * FROM audit_logs WHERE tenant_id = $1 AND action = 'SETTINGS_UPDATE' ORDER BY timestamp DESC LIMIT 1`,
    [tenantAId]
  );
  assert(settLog.rows.length > 0, 'Expected SETTINGS_UPDATE audit log in DB');
});

// Test 3: Query GET /api/audit-logs and GET /api/audit-logs/dashboard
suite.test('Test 3: GET /api/audit-logs returns real database records and KPIs for Tenant Admin', async () => {
  const dashRes = await apiRequest('/api/audit-logs/dashboard', {
    headers: tenantAAuth.headers
  });
  assertStatus(dashRes, 200);
  assert(dashRes.body.eventsToday >= 1, 'Expected eventsToday >= 1');

  const logsRes = await apiRequest('/api/audit-logs', {
    headers: tenantAAuth.headers
  });
  assertStatus(logsRes, 200);
  assert(Array.isArray(logsRes.body), 'Expected array of audit logs');
  assert(logsRes.body.length > 0, 'Expected non-empty audit logs array');
  assert(logsRes.body[0].id, 'Expected audit record to have id');
  assert(logsRes.body[0].action, 'Expected audit record to have action');
  assert(logsRes.body[0].user, 'Expected audit record to have user');
  assert(logsRes.body[0].time, 'Expected audit record to have time');
});

// Test 4: Branch Filtering Includes Branch-Scoped and Tenant-Wide Events
suite.test('Test 4: Branch filtering with X-Branch-Id header returns accessible audit logs', async () => {
  const branchHeaders = {
    ...tenantAAuth.headers,
    'x-branch-id': tenantABranchId
  };

  const logsRes = await apiRequest('/api/audit-logs', {
    headers: branchHeaders
  });
  assertStatus(logsRes, 200);
  assert(Array.isArray(logsRes.body), 'Expected array of audit logs with branch header');
  assert(logsRes.body.length > 0, 'Expected logs with branch context to be non-zero');

  const dashRes = await apiRequest('/api/audit-logs/dashboard', {
    headers: branchHeaders
  });
  assertStatus(dashRes, 200);
  assert(dashRes.body.eventsToday >= 1, 'Expected dashboard KPIs to reflect events');
});

// Test 5: Tab Filtering (logins, security_events, data_changes, permission_changes)
suite.test('Test 5: Tab filtering returns accurately segregated audit sub-streams', async () => {
  const loginsRes = await apiRequest('/api/audit-logs?tab=logins', {
    headers: tenantAAuth.headers
  });
  assertStatus(loginsRes, 200);
  assert(Array.isArray(loginsRes.body), 'Expected array for logins tab');
  loginsRes.body.forEach(l => {
    assert(l.action.toLowerCase().includes('login') || l.action.toLowerCase().includes('logout'), `Expected login action, got ${l.action}`);
  });

  const dataRes = await apiRequest('/api/audit-logs?tab=data_changes', {
    headers: tenantAAuth.headers
  });
  assertStatus(dataRes, 200);
  assert(Array.isArray(dataRes.body), 'Expected array for data_changes tab');
  dataRes.body.forEach(l => {
    assert(
      l.action.includes('CREATE') || l.action.includes('UPDATE') || l.action.includes('DELETE'),
      `Expected data modification action, got ${l.action}`
    );
  });
});

// Test 6: Module & Severity Filtering
suite.test('Test 6: Module and Severity filters correctly restrict query results', async () => {
  const modRes = await apiRequest('/api/audit-logs?module=procurement', {
    headers: tenantAAuth.headers
  });
  assertStatus(modRes, 200);
  assert(Array.isArray(modRes.body), 'Expected array for procurement module filter');
  modRes.body.forEach(l => {
    assertEqual(l.module, 'procurement');
  });

  const sevRes = await apiRequest('/api/audit-logs?severity=HIGH', {
    headers: tenantAAuth.headers
  });
  assertStatus(sevRes, 200);
  assert(Array.isArray(sevRes.body), 'Expected array for severity filter');
  sevRes.body.forEach(l => {
    assertEqual(l.severity, 'HIGH');
  });
});

// Test 7: Multi-Tenant Isolation
suite.test('Test 7: Multi-Tenant Isolation (Tenant A never sees Tenant B audit records)', async () => {
  const aLogsRes = await apiRequest('/api/audit-logs', { headers: tenantAAuth.headers });
  const bLogsRes = await apiRequest('/api/audit-logs', { headers: tenantBAuth.headers });

  assertStatus(aLogsRes, 200);
  assertStatus(bLogsRes, 200);

  const aLogIds = new Set(aLogsRes.body.map(l => l.id));
  const bLogIds = new Set(bLogsRes.body.map(l => l.id));

  // Ensure no overlap between Tenant A and Tenant B audit IDs
  let overlapCount = 0;
  for (const id of aLogIds) {
    if (bLogIds.has(id)) {
      overlapCount++;
    }
  }
  assertEqual(overlapCount, 0, 'Detected cross-tenant audit log leak!');
});

// Test 8: Sensitive Data Sanitization Check
suite.test('Test 8: Sensitive credentials (passwords, tokens, secrets) are sanitized from audit logs', async () => {
  const rawLogs = await queryDB(
    `SELECT details FROM audit_logs WHERE details IS NOT NULL ORDER BY timestamp DESC LIMIT 50`
  );

  rawLogs.rows.forEach(r => {
    const detailsStr = JSON.stringify(r.details).toLowerCase();
    assert(!detailsStr.includes('"password":'), 'Found raw password in audit details payload!');
    assert(!detailsStr.includes('"token":'), 'Found raw token in audit details payload!');
    assert(!detailsStr.includes('"refreshtoken":'), 'Found raw refreshToken in audit details payload!');
    assert(!detailsStr.includes('"secret":'), 'Found raw secret in audit details payload!');
  });
});

if (require.main === module) {
  suite.run();
}

module.exports = suite;
