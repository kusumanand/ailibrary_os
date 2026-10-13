require('dotenv').config({ path: __dirname + '/../.env' });
const pool = require('../db/pool');

const API_BASE = process.env.API_URL || 'http://127.0.0.1:5000/api';

let passCount = 0;
let failCount = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passCount++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failCount++;
  }
}

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const data = await res.json().catch(() => ({}));
  const headers = {};
  res.headers.forEach((val, key) => { headers[key.toLowerCase()] = val; });
  return { status: res.status, data, headers };
}

async function runPhase4HardeningSuite() {
  console.log('\n🛡️  ================================================================');
  console.log('🛡️  RUNNING PHASE 4 PRODUCTION HARDENING & SECURITY SUITE');
  console.log('🛡️  ================================================================\n');

  // 0. Login as admin & member for test tokens
  const adminLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin.standard@demo-library.com', password: 'Demo@12345' })
  });
  assert(adminLogin.status === 200, 'Tenant admin logged in successfully');
  const adminToken = adminLogin.data.tokens.accessToken;
  const tenantId = adminLogin.data.user.tenantId || adminLogin.data.user.tenant_id;

  const memberLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'member@demo-library.com', password: 'Demo@12345' })
  });
  assert(memberLogin.status === 200, 'Member logged in successfully');
  const memberToken = memberLogin.data.tokens.accessToken;
  const memberId = memberLogin.data.user.id;

  // -------------------------------------------------------------------------
  console.log('\n--- 1. REQUEST CORRELATION & OBSERVABILITY (X-Request-Id) ---');
  // -------------------------------------------------------------------------
  // Server generates X-Request-Id automatically
  const autoReqRes = await request('/health');
  assert(autoReqRes.headers['x-request-id'] && autoReqRes.headers['x-request-id'].startsWith('req_'), 'Server generates automated X-Request-Id header');
  assert(autoReqRes.data.requestId === autoReqRes.headers['x-request-id'], 'Payload requestId matches X-Request-Id header');

  // Server preserves incoming client X-Request-Id
  const customId = 'client_req_telemetry_12345';
  const preservedRes = await request('/health', {
    headers: { 'X-Request-Id': customId }
  });
  assert(preservedRes.headers['x-request-id'] === customId, 'Server preserves incoming client X-Request-Id');
  assert(preservedRes.data.requestId === customId, 'Health payload echoes client X-Request-Id');

  // -------------------------------------------------------------------------
  console.log('\n--- 2. PROBES: HEALTH & READINESS ENDPOINTS ---');
  // -------------------------------------------------------------------------
  // GET /api/health
  const healthRes = await request('/health');
  assert(healthRes.status === 200, 'GET /api/health returns 200 OK');
  assert(healthRes.data.status === 'healthy' && healthRes.data.database === 'connected', 'Health status is healthy and database is connected');

  // GET /api/ready
  const readyRes = await request('/ready');
  assert(readyRes.status === 200, 'GET /api/ready returns 200 OK');
  assert(readyRes.data.status === 'ready', 'Readiness probe returns status ready');
  assert(typeof readyRes.data.database?.latencyMs === 'number', 'Readiness probe returns database latency measurement');
  assert(readyRes.data.database?.activeTenants >= 1, 'Readiness probe reports active tenants');

  // -------------------------------------------------------------------------
  console.log('\n--- 3. CENTRAL STRUCTURED ERROR SANITIZATION ---');
  // -------------------------------------------------------------------------
  // Malformed JSON request body
  const malformedRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"email": invalid_json_syntax}'
  });
  const malformedData = await malformedRes.json().catch(() => ({}));
  assert(malformedRes.status === 400, 'Malformed JSON returns 400 Bad Request');
  assert(malformedData.code === 'BAD_REQUEST', 'Error response provides standardized error code');
  assert(!!malformedData.requestId, 'Error response includes tracking requestId');

  // Not Found 404 Route
  const notFoundRes = await request('/non-existent-endpoint-xyz');
  assert(notFoundRes.status === 404, 'Unknown endpoint returns 404 Not Found');
  assert(notFoundRes.data.code === 'NOT_FOUND', '404 error response includes NOT_FOUND code');

  // -------------------------------------------------------------------------
  console.log('\n--- 4. MULTI-TENANT ISOLATION & IDOR DEFENSE ---');
  // -------------------------------------------------------------------------
  // Attempting to query an audit log or report with another tenant's ID
  const crossTenantLogs = await request('/audit-logs?tenantId=00000000-0000-0000-0000-000000000000', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert(crossTenantLogs.status === 200, 'Audit logs request succeeds with tenant context');
  // Verify all returned logs strictly belong to authorized admin's tenant
  const logsArray = Array.isArray(crossTenantLogs.data) ? crossTenantLogs.data : crossTenantLogs.data?.data || [];
  const foreignLogs = logsArray.filter(l => l.tenantId && l.tenantId !== tenantId);
  assert(foreignLogs.length === 0, 'Server-side tenant isolation strictly blocks cross-tenant data leakage');

  // Member cannot access another member's loan history
  const memberHistory = await request('/circulation/my-history', {
    headers: { Authorization: `Bearer ${memberToken}` }
  });
  assert(memberHistory.status === 200, 'Member history endpoint responds with 200');
  const historyArray = Array.isArray(memberHistory.data) ? memberHistory.data : [];
  const foreignMemberLoans = historyArray.filter(l => l.memberId && l.memberId !== memberId);
  assert(foreignMemberLoans.length === 0, 'User IDOR protection ensures member only sees own loan history');

  // -------------------------------------------------------------------------
  console.log('\n--- 5. SQL INJECTION & INPUT TAMPERING IMMUNITY ---');
  // -------------------------------------------------------------------------
  // Search injection attempts
  const sqliSearch = await request('/search?q=\'%20OR%201=1;--&type=books', {
    headers: { Authorization: `Bearer ${memberToken}` }
  });
  assert(sqliSearch.status === 200 || sqliSearch.status === 400, 'Search handles SQL injection payloads safely without 500 DB crash');

  // Book title with raw SQL statements in creation
  const sqliBookRes = await request('/books', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      isbn: `978-${Date.now().toString().slice(-9)}`,
      title: "'; DROP TABLE test_dummy; --",
      author: 'Test Author',
      category: 'Computer Science'
    })
  });
  assert(sqliBookRes.status === 201, 'Book with SQL meta-characters safely parameterized and inserted (201)');
  // Clean up test book
  if (sqliBookRes.data?.id) {
    await pool.query('DELETE FROM books WHERE id = $1', [sqliBookRes.data.id]);
  }

  // -------------------------------------------------------------------------
  console.log('\n--- 6. SECURITY HEADERS VERIFICATION ---');
  // -------------------------------------------------------------------------
  const headerCheckRes = await request('/health');
  assert(headerCheckRes.headers['x-content-type-options'] === 'nosniff', 'X-Content-Type-Options: nosniff header present');
  assert(headerCheckRes.headers['x-frame-options'] === 'SAMEORIGIN' || !!headerCheckRes.headers['content-security-policy'], 'Frameguard / Clickjacking protection active');

  console.log('\n================================================================');
  console.log(`🏁 PHASE 4 TEST SUITE COMPLETE: ${passCount} PASSED, ${failCount} FAILED`);
  console.log('================================================================\n');

  if (failCount > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runPhase4HardeningSuite().catch(err => {
  console.error('Phase 4 Test Suite Error:', err);
  process.exit(1);
});
