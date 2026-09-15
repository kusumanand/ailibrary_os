const assert = require('assert');

const API_BASE = 'http://localhost:5000/api';
const FRONTEND_ORIGIN = 'http://localhost:3000';

async function runFullAuthVerification() {
  console.log('================================================================');
  console.log('🚀 RUNNING COMPLETE END-TO-END AUTH & LOGIN VERIFICATION SUITE');
  console.log('================================================================\n');

  // 1. Health & Database Check
  console.log('--- TEST 1: Health & Database Connectivity Check ---');
  const healthRes = await fetch(`${API_BASE}/health`);
  assert.strictEqual(healthRes.status, 200, 'Health endpoint must return 200 OK');
  const healthData = await healthRes.json();
  assert.strictEqual(healthData.status, 'healthy', 'System status should be healthy');
  assert.strictEqual(healthData.database, 'connected', 'Database must be connected');
  console.log('✅ Health check passed:', healthData.system, '| DB:', healthData.database);

  // 2. CORS Preflight & Headers Check
  console.log('\n--- TEST 2: CORS Preflight & Allow-Origin Check ---');
  const corsPreflightRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'OPTIONS',
    headers: {
      'Origin': FRONTEND_ORIGIN,
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'Content-Type, Authorization, X-Branch-Id'
    }
  });
  assert.strictEqual(corsPreflightRes.status, 204, 'CORS Preflight must return 204 No Content');
  const allowOrigin = corsPreflightRes.headers.get('access-control-allow-origin');
  assert.strictEqual(allowOrigin, FRONTEND_ORIGIN, `CORS allow-origin must match ${FRONTEND_ORIGIN}`);
  console.log('✅ CORS preflight verified. Access-Control-Allow-Origin:', allowOrigin);

  // 3. Demo Role Logins End-to-End
  console.log('\n--- TEST 3: All 5 Demo Role Logins & JWT Generation ---');
  const demoAccounts = [
    { label: 'Tenant Admin', role: 'tenant_admin', email: 'admin.standard@demo-library.com', password: 'Demo@12345', expectedTier: 'standard' },
    { label: 'Librarian', role: 'librarian', email: 'librarian@demo-library.com', password: 'Demo@12345', expectedTier: 'standard' },
    { label: 'Assistant Librarian', role: 'assistant_librarian', email: 'assistant@demo-library.com', password: 'Demo@12345', expectedTier: 'standard' },
    { label: 'Member', role: 'member', email: 'member@demo-library.com', password: 'Demo@12345', expectedTier: 'standard' },
    { label: 'Guest', role: 'guest', email: 'guest@demo-library.com', password: 'Demo@12345', expectedTier: 'standard' }
  ];

  const authSessions = {};

  for (const account of demoAccounts) {
    const loginRes = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Origin': FRONTEND_ORIGIN
      },
      body: JSON.stringify({ email: account.email, password: account.password })
    });

    assert.strictEqual(loginRes.status, 200, `Login for ${account.label} must return 200 OK`);
    const loginBody = await loginRes.json();

    assert(loginBody.user, 'Login response must contain user object');
    assert.strictEqual(loginBody.user.role, account.role, `User role must match ${account.role}`);
    assert.strictEqual(loginBody.user.email, account.email, `User email must match ${account.email}`);
    assert(loginBody.tokens?.accessToken, 'Login response must contain access token');
    assert(loginBody.tokens?.refreshToken, 'Login response must contain refresh token');

    authSessions[account.role] = {
      user: loginBody.user,
      tokens: loginBody.tokens
    };

    console.log(`✅ [${account.label}] Login OK | User ID: ${loginBody.user.id} | Role: ${loginBody.user.role} | Tenant: ${loginBody.user.tenant_name}`);
  }

  // 4. Authenticated /api/auth/me Profile Check
  console.log('\n--- TEST 4: Token Validation & Authenticated Profile (/api/auth/me) ---');
  const tenantAdminSession = authSessions['tenant_admin'];
  const meRes = await fetch(`${API_BASE}/auth/me`, {
    headers: {
      'Authorization': `Bearer ${tenantAdminSession.tokens.accessToken}`,
      'Origin': FRONTEND_ORIGIN
    }
  });
  assert.strictEqual(meRes.status, 200, '/api/auth/me must return 200 for authenticated user');
  const meData = await meRes.json();
  assert.strictEqual(meData.email, tenantAdminSession.user.email);
  console.log('✅ /api/auth/me verified:', meData.fullName, `(${meData.role})`);

  // 5. Dashboard Data Fetch After Login
  console.log('\n--- TEST 5: Dashboard API Requests After Login ---');
  const dashRes = await fetch(`${API_BASE}/dashboard/overview`, {
    headers: {
      'Authorization': `Bearer ${tenantAdminSession.tokens.accessToken}`,
      'X-Branch-Id': tenantAdminSession.user.branch_id || '',
      'Origin': FRONTEND_ORIGIN
    }
  });
  assert.strictEqual(dashRes.status, 200, '/api/dashboard/overview must return 200 OK');
  const dashData = await dashRes.json();
  console.log('✅ Dashboard overview loaded successfully | Total Books:', dashData.totalBooks || dashData.stats?.totalBooks || 'OK', '| Members:', dashData.totalMembers || dashData.stats?.totalMembers || 'OK');

  // 6. Branch Network Resolution
  console.log('\n--- TEST 6: Branch Context & Isolation ---');
  const branchesRes = await fetch(`${API_BASE}/branches`, {
    headers: {
      'Authorization': `Bearer ${tenantAdminSession.tokens.accessToken}`,
      'Origin': FRONTEND_ORIGIN
    }
  });
  assert.strictEqual(branchesRes.status, 200, '/api/branches must return 200 OK');
  const branches = await branchesRes.json();
  console.log('✅ Branches retrieved:', Array.isArray(branches) ? `${branches.length} branch(es)` : 'OK');

  // 7. Token Refresh Flow
  console.log('\n--- TEST 7: Token Refresh (/api/auth/refresh) & Rotation ---');
  const refreshRes = await fetch(`${API_BASE}/auth/refresh`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Origin': FRONTEND_ORIGIN
    },
    body: JSON.stringify({ refreshToken: tenantAdminSession.tokens.refreshToken })
  });
  assert.strictEqual(refreshRes.status, 200, 'Token refresh must return 200 OK');
  const refreshBody = await refreshRes.json();
  assert(refreshBody.tokens?.accessToken, 'Refreshed access token must exist');
  assert(refreshBody.tokens?.refreshToken, 'Refreshed new refresh token must exist');
  console.log('✅ Token refresh and rotation succeeded with new tokens');

  // 8. Logout & Revocation
  console.log('\n--- TEST 8: Logout & Refresh Token Revocation ---');
  const logoutRes = await fetch(`${API_BASE}/auth/logout`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Origin': FRONTEND_ORIGIN
    },
    body: JSON.stringify({ refreshToken: refreshBody.tokens.refreshToken })
  });
  assert.strictEqual(logoutRes.status, 200, 'Logout must return 200 OK');
  console.log('✅ Logout succeeded. Refresh token revoked.');

  // Try refreshing with the revoked token - must fail with 401
  const postLogoutRefresh = await fetch(`${API_BASE}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: refreshBody.tokens.refreshToken })
  });
  assert.strictEqual(postLogoutRefresh.status, 401, 'Revoked token must be rejected with 401');
  console.log('✅ Revoked token correctly rejected with HTTP 401');

  // 9. Error Handling: Invalid Credentials
  console.log('\n--- TEST 9: Error Handling for Invalid Credentials ---');
  const badLoginRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin.standard@demo-library.com', password: 'WrongPassword999!' })
  });
  assert.strictEqual(badLoginRes.status, 401, 'Bad credentials must return 401');
  const badBody = await badLoginRes.json();
  assert.strictEqual(badBody.error, 'Invalid email or password', 'Clean error message returned');
  console.log('✅ Invalid password returned clean 401 message:', badBody.error);

  // 10. Frontend Next.js /login and /dashboard page HTTP responses
  console.log('\n--- TEST 10: Frontend Server Response & Compilation ---');
  const loginPageRes = await fetch('http://localhost:3000/login');
  assert.strictEqual(loginPageRes.status, 200, 'Frontend /login page must return 200 OK');
  const loginHtml = await loginPageRes.text();
  assert(loginHtml.includes('LIBRARICORE'), 'Login page must include brand title LIBRARICORE');
  console.log('✅ Frontend /login page successfully served (HTTP 200)');

  const dashPageRes = await fetch('http://localhost:3000/dashboard');
  assert.strictEqual(dashPageRes.status, 200, 'Frontend /dashboard page must return 200 OK');
  console.log('✅ Frontend /dashboard page successfully served (HTTP 200)');

  console.log('\n================================================================');
  console.log('🎉 ALL 10 AUTHENTICATION & LOGIN TESTS PASSED SUCCESSFULLY');
  console.log('================================================================');
}

runFullAuthVerification().catch((err) => {
  console.error('❌ TEST FAILED:', err);
  process.exit(1);
});
