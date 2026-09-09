const { TestSuite, apiRequest, loginUser, assert, assertEqual, assertStatus, queryDB } = require('./test_helpers');

const suite = new TestSuite('01. Authentication, Sessions & Security Tokens');

// 1. Health & Ready Probes
suite.test('GET /api/health returns healthy database status', async () => {
  const res = await apiRequest('/api/health');
  assertStatus(res, 200);
  assertEqual(res.body.status, 'healthy');
  assertEqual(res.body.database, 'connected');
  assert(res.body.requestId, 'Expected requestId in health response');
});

suite.test('GET /api/ready returns ready status and DB latency', async () => {
  const res = await apiRequest('/api/ready');
  assertStatus(res, 200);
  assertEqual(res.body.status, 'ready');
  assertEqual(res.body.database?.status, 'connected');
  assert(typeof res.body.database?.latencyMs === 'number', 'Expected latencyMs number');
});

// 2. Successful Logins Across Roles
suite.test('Super Admin login with valid credentials', async () => {
  const res = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email: 'super_admin@demo-library.com', password: 'Demo@12345' }
  });
  assertStatus(res, 200);
  const token = res.body?.tokens?.accessToken || res.body?.accessToken;
  const refresh = res.body?.tokens?.refreshToken || res.body?.refreshToken;
  assert(token, 'Missing accessToken');
  assert(refresh, 'Missing refreshToken');
  assertEqual(res.body.user.role, 'super_admin');
});

suite.test('Tenant Admin login with valid credentials', async () => {
  const res = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin.standard@demo-library.com', password: 'Demo@12345' }
  });
  assertStatus(res, 200);
  const token = res.body?.tokens?.accessToken || res.body?.accessToken;
  assert(token, 'Missing accessToken');
  assertEqual(res.body.user.role, 'tenant_admin');
  assert(res.body.user.tenant_id || res.body.user.tenantId, 'Missing tenantId on user');
});

suite.test('Librarian login with valid credentials', async () => {
  const res = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email: 'librarian@demo-library.com', password: 'Demo@12345' }
  });
  assertStatus(res, 200);
  assertEqual(res.body.user.role, 'librarian');
});

suite.test('Assistant Librarian login with valid credentials', async () => {
  const res = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email: 'assistant@demo-library.com', password: 'Demo@12345' }
  });
  assertStatus(res, 200);
  assertEqual(res.body.user.role, 'assistant_librarian');
});

suite.test('Member login with valid credentials', async () => {
  const res = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email: 'member@demo-library.com', password: 'Demo@12345' }
  });
  assertStatus(res, 200);
  assertEqual(res.body.user.role, 'member');
});

// 3. Negative Authentication Cases
suite.test('Login rejected with wrong password (401)', async () => {
  const res = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin.standard@demo-library.com', password: 'WrongPassword!999' }
  });
  assert(res.status === 401 || res.status === 400, `Expected 401/400, got ${res.status}`);
  assert(res.body.error, 'Expected error message');
});

suite.test('Login rejected with non-existent user (401/404)', async () => {
  const res = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email: 'ghost.user.999@nonexistent.domain', password: 'Demo@12345' }
  });
  assert(res.status === 401 || res.status === 404, `Expected 401/404, got ${res.status}`);
});

suite.test('Login rejected with empty email or password (400)', async () => {
  const res = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email: '', password: '' }
  });
  assertStatus(res, 400);
});

// 4. Token Introspection & Profile Verification (/api/auth/me)
suite.test('GET /api/auth/me returns authenticated user details', async () => {
  const auth = await loginUser('librarian@demo-library.com');
  const res = await apiRequest('/api/auth/me', { headers: auth.headers });
  assertStatus(res, 200);
  assertEqual(res.body.email, 'librarian@demo-library.com');
  assertEqual(res.body.role, 'librarian');
  assert(!res.body.password_hash, 'Security violation: password_hash leaked in /me');
});

suite.test('GET /api/auth/me rejected with missing token (401)', async () => {
  const res = await apiRequest('/api/auth/me');
  assertStatus(res, 401);
});

suite.test('GET /api/auth/me rejected with malformed token (401)', async () => {
  const res = await apiRequest('/api/auth/me', {
    headers: { 'Authorization': 'Bearer invalid.token.garbage' }
  });
  assertStatus(res, 401);
});

// 5. Refresh Token Flow
suite.test('POST /api/auth/refresh rotates tokens successfully', async () => {
  const loginRes = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin.standard@demo-library.com', password: 'Demo@12345' }
  });
  const refreshToken = loginRes.body?.tokens?.refreshToken || loginRes.body?.refreshToken;
  assert(refreshToken, 'Expected refreshToken');

  const refreshRes = await apiRequest('/api/auth/refresh', {
    method: 'POST',
    body: { refreshToken }
  });
  assertStatus(refreshRes, 200);
  assert(refreshRes.body?.tokens?.accessToken || refreshRes.body?.accessToken, 'Missing new accessToken');
});

suite.test('POST /api/auth/refresh rejected with invalid refresh token', async () => {
  const res = await apiRequest('/api/auth/refresh', {
    method: 'POST',
    body: { refreshToken: 'invalid_refresh_token_string' }
  });
  assert(res.status === 401 || res.status === 403, `Expected 401/403, got ${res.status}`);
});

// 6. User Registration & Lifecycle
suite.test('POST /api/auth/register-member creates new user account in DB', async () => {
  const uniqueEmail = `qa_test_user_${Date.now()}@demo-library.com`;
  
  // Find a tenant
  const tenantRes = await queryDB('SELECT id FROM tenants WHERE subdomain = $1', ['demo-standard']);
  const tenantId = tenantRes.rows[0]?.id;
  assert(tenantId, 'Tenant demo-standard not found in DB');

  const res = await apiRequest('/api/auth/register-member', {
    method: 'POST',
    body: {
      tenantId,
      email: uniqueEmail,
      password: 'TestPassword@123',
      fullName: 'QA Automated Test Member'
    }
  });

  assert(res.status === 200 || res.status === 201, `Registration failed with status ${res.status}: ${JSON.stringify(res.body)}`);

  // Verify in PostgreSQL database directly
  const dbUser = await queryDB('SELECT id, email, full_name, role, is_active FROM users WHERE email = $1', [uniqueEmail]);
  assertEqual(dbUser.rows.length, 1, 'Registered user not found in PostgreSQL');
  assertEqual(dbUser.rows[0].email, uniqueEmail);
  // Activate user for login verification
  await queryDB("UPDATE users SET account_status = 'ACTIVE', is_active = true WHERE email = $1", [uniqueEmail]);

  // Verify login with new credentials
  const newLogin = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email: uniqueEmail, password: 'TestPassword@123' }
  });
  assertStatus(newLogin, 200);

  // Cleanup test user
  await queryDB('DELETE FROM users WHERE email = $1', [uniqueEmail]);
});

// 7. Duplicate Email Registration Rejection
suite.test('POST /api/auth/register-member rejects duplicate email within same tenant', async () => {
  const tenantRes = await queryDB('SELECT id FROM tenants WHERE subdomain = $1', ['demo-standard']);
  const tenantId = tenantRes.rows[0]?.id;

  const res = await apiRequest('/api/auth/register-member', {
    method: 'POST',
    body: {
      tenantId,
      email: 'admin.standard@demo-library.com',
      password: 'TestPassword@123',
      fullName: 'Duplicate Admin'
    }
  });

  assert(res.status === 400 || res.status === 409, `Expected 400/409 duplicate email error, got ${res.status}`);
});

module.exports = suite;

if (require.main === module) {
  suite.run().then(res => {
    process.exit(res.failed > 0 ? 1 : 0);
  });
}
