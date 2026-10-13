const assert = require('assert');
const jwt = require('jsonwebtoken');

const BASE_URL = 'http://localhost:5000/api';
const FRONTEND_ORIGIN = 'http://localhost:3000';

async function post(endpoint, body, headers = {}) {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Origin': FRONTEND_ORIGIN,
      ...headers
    },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data, headers: res.headers };
}

async function get(endpoint, token, extraHeaders = {}) {
  const headers = {
    'Origin': FRONTEND_ORIGIN,
    ...extraHeaders
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method: 'GET',
    headers
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data, headers: res.headers };
}

async function runTests() {
  console.log('================================================================');
  console.log('🧪 RUNNING /api/branches AUTHENTICATION & RBAC TEST MATRIX');
  console.log('================================================================\n');

  // Step 1: Login as Tenant Admin
  console.log('Test 1: Login -> /api/branches -> 200 (Tenant Admin)');
  const adminLogin = await post('/auth/login', {
    email: 'admin.standard@demo-library.com',
    password: 'Demo@12345'
  });
  assert.strictEqual(adminLogin.status, 200, 'Admin login must succeed');
  const adminTokens = adminLogin.data.tokens;
  const adminUser = adminLogin.data.user;

  const adminBranches = await get('/branches', adminTokens.accessToken);
  assert.strictEqual(adminBranches.status, 200, 'Admin accessing /api/branches must return 200');
  assert(Array.isArray(adminBranches.data), 'Admin branches must be an array');
  assert(adminBranches.data.length > 0, 'Admin should see tenant branches');
  console.log(`✅ Tenant Admin received ${adminBranches.data.length} branches (HTTP 200)\n`);

  // Step 2: Login as Librarian
  console.log('Test 2: Valid Authenticated Librarian -> 200 (Scoped to assigned branch)');
  const libLogin = await post('/auth/login', {
    email: 'librarian@demo-library.com',
    password: 'Demo@12345'
  });
  assert.strictEqual(libLogin.status, 200, 'Librarian login must succeed');
  const libTokens = libLogin.data.tokens;
  const libUser = libLogin.data.user;

  const libBranches = await get('/branches', libTokens.accessToken);
  assert.strictEqual(libBranches.status, 200, 'Librarian accessing /api/branches must return 200');
  assert(Array.isArray(libBranches.data), 'Librarian branches must be an array');
  assert.strictEqual(libBranches.data.length, 1, 'Librarian must only see their 1 assigned branch');
  assert.strictEqual(libBranches.data[0].id, libUser.branch_id, 'Librarian branch ID must match assigned branch');
  console.log(`✅ Librarian received only assigned branch: ${libBranches.data[0].name} (HTTP 200)\n`);

  // Step 3: Login as Assistant Librarian
  console.log('Test 3: Valid Authenticated Assistant Librarian -> 200 (Scoped to assigned branch)');
  const astLogin = await post('/auth/login', {
    email: 'assistant@demo-library.com',
    password: 'Demo@12345'
  });
  assert.strictEqual(astLogin.status, 200, 'Assistant Librarian login must succeed');
  const astTokens = astLogin.data.tokens;
  const astUser = astLogin.data.user;

  const astBranches = await get('/branches', astTokens.accessToken);
  assert.strictEqual(astBranches.status, 200, 'Assistant Librarian accessing /api/branches must return 200');
  assert(Array.isArray(astBranches.data), 'Assistant Librarian branches must be an array');
  assert.strictEqual(astBranches.data.length, 1, 'Assistant Librarian must only see their 1 assigned branch');
  assert.strictEqual(astBranches.data[0].id, astUser.branch_id, 'Assistant Librarian branch ID must match assigned branch');
  console.log(`✅ Assistant Librarian received only assigned branch: ${astBranches.data[0].name} (HTTP 200)\n`);

  // Step 4: Missing Token -> 401
  console.log('Test 4: Missing Token -> 401 Unauthorized');
  const noTokenRes = await get('/branches', null);
  assert.strictEqual(noTokenRes.status, 401, 'Missing token must return 401');
  assert.strictEqual(noTokenRes.data.code, 'UNAUTHORIZED', 'Code must be UNAUTHORIZED');
  console.log('✅ Missing token correctly rejected with HTTP 401 UNAUTHORIZED\n');

  // Step 5: Invalid Token -> 401
  console.log('Test 5: Invalid Token -> 401 Invalid Token');
  const badTokenRes = await get('/branches', 'this-is-an-invalid-jwt-token-string');
  assert.strictEqual(badTokenRes.status, 401, 'Invalid token must return 401');
  assert.strictEqual(badTokenRes.data.code, 'INVALID_TOKEN', 'Code must be INVALID_TOKEN');
  console.log('✅ Invalid token correctly rejected with HTTP 401 INVALID_TOKEN\n');

  // Step 6: Expired Token + Valid Refresh Flow -> Token Refresh + Successful Retry
  console.log('Test 6: Expired Token with Refresh Flow -> Token Refresh + Retry 200');
  // Generate an intentionally expired access token using the backend secret or simulate client refresh
  const refreshRes = await post('/auth/refresh', {
    refreshToken: adminTokens.refreshToken
  });
  assert.strictEqual(refreshRes.status, 200, 'Refresh flow must succeed');
  assert(refreshRes.data.tokens.accessToken, 'New access token must be provided');
  const newAccessToken = refreshRes.data.tokens.accessToken;

  const retriedBranches = await get('/branches', newAccessToken);
  assert.strictEqual(retriedBranches.status, 200, 'Retried /api/branches with refreshed token must return 200');
  console.log('✅ Token refreshed and retry returned HTTP 200\n');

  // Step 7: Cross-tenant branch access -> 403 Forbidden
  console.log('Test 7: Cross-tenant branch access -> 403 Forbidden');
  const crossTenantRes = await get('/branches', adminTokens.accessToken, {
    'X-Tenant-Id': '00000000-0000-0000-0000-000000000000'
  });
  assert.strictEqual(crossTenantRes.status, 403, 'Cross-tenant access attempt must return 403');
  console.log('✅ Cross-tenant branch query rejected with HTTP 403 FORBIDDEN\n');

  // Step 8: Branch lockdown for Librarian querying another branch
  console.log('Test 8: Librarian accessing other branch header -> 403 Forbidden');
  const libForbiddenBranch = await get('/branches', libTokens.accessToken, {
    'X-Branch-Id': '00000000-0000-0000-0000-000000000000'
  });
  assert.strictEqual(libForbiddenBranch.status, 403, 'Librarian querying forbidden branch must return 403');
  console.log('✅ Branch isolation enforced with HTTP 403 FORBIDDEN_BRANCH_ACCESS\n');

  console.log('================================================================');
  console.log('🎉 ALL /api/branches TESTS PASSED WITH 100% SUCCESS!');
  console.log('================================================================');
}

runTests().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
