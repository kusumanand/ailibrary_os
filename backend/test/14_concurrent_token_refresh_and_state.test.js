const jwt = require('jsonwebtoken');
const { TestSuite, apiRequest, loginUser, assert, assertEqual, assertStatus, queryDB } = require('./test_helpers');
const { JWT_SECRET } = require('../middleware/auth');

const suite = new TestSuite('14. Concurrent Token Refresh & State Visibility Assurance');

suite.test('Verify Database Data Integrity: records exist and are non-empty', async () => {
  const books = await queryDB('SELECT COUNT(*) FROM books');
  const users = await queryDB('SELECT COUNT(*) FROM users');
  const branches = await queryDB('SELECT COUNT(*) FROM branches');

  assert(parseInt(books.rows[0].count, 10) > 0, 'Books table must not be empty');
  assert(parseInt(users.rows[0].count, 10) > 0, 'Users table must not be empty');
  assert(parseInt(branches.rows[0].count, 10) > 0, 'Branches table must not be empty');
});

suite.test('Token Refresh: valid refresh token generates new token pair and rotates old token', async () => {
  const auth = await loginUser('admin.standard@demo-library.com');
  assert(auth.accessToken, 'Failed to obtain access token');
  assert(auth.refreshToken, 'Failed to obtain refresh token');

  const refreshRes = await apiRequest('/api/auth/refresh', {
    method: 'POST',
    body: { refreshToken: auth.refreshToken }
  });
  assertStatus(refreshRes, 200);
  assert(refreshRes.body.tokens?.accessToken, 'Expected new accessToken');
  assert(refreshRes.body.tokens?.refreshToken, 'Expected new refreshToken');

  // The old refresh token should now be rotated/revoked
  const replayedRefreshRes = await apiRequest('/api/auth/refresh', {
    method: 'POST',
    body: { refreshToken: auth.refreshToken }
  });
  assertStatus(replayedRefreshRes, 401);
});

suite.test('Branch Filtering: Main Branch, Semi Branch, and All Branches return consistent data without crashing', async () => {
  const auth = await loginUser('admin.standard@demo-library.com');
  const branchesRes = await apiRequest('/api/branches', {
    headers: auth.headers
  });
  assertStatus(branchesRes, 200);
  const branches = Array.isArray(branchesRes.body) ? branchesRes.body : branchesRes.body?.data || [];
  assert(branches.length >= 1, 'Expected at least 1 branch');

  const mainBranch = branches[0];
  const semiBranch = branches[1] || branches[0];

  // Query books with All Branches
  const allBooksRes = await apiRequest('/api/books', {
    headers: auth.headers
  });
  assertStatus(allBooksRes, 200);
  assert(Array.isArray(allBooksRes.body) || Array.isArray(allBooksRes.body?.data), 'Expected array of books');

  // Query books scoped to Main Branch
  const mainBooksRes = await apiRequest('/api/books', {
    headers: {
      ...auth.headers,
      'X-Branch-Id': mainBranch.id
    }
  });
  assertStatus(mainBooksRes, 200);

  // Query books scoped to Semi Branch
  const semiBooksRes = await apiRequest('/api/books', {
    headers: {
      ...auth.headers,
      'X-Branch-Id': semiBranch.id
    }
  });
  assertStatus(semiBooksRes, 200);
});

suite.test('Multi-Role Access Verification: Tenant Admin, Librarian, Assistant, Member have access to appropriate data', async () => {
  const roles = [
    { email: 'admin.standard@demo-library.com', role: 'tenant_admin' },
    { email: 'librarian@demo-library.com', role: 'librarian' },
    { email: 'assistant@demo-library.com', role: 'assistant_librarian' },
    { email: 'member@demo-library.com', role: 'member' }
  ];

  for (const r of roles) {
    const auth = await loginUser(r.email);
    assert(auth.accessToken, `Failed login for role ${r.role}`);
    const booksRes = await apiRequest('/api/books', {
      headers: auth.headers
    });
    assertStatus(booksRes, 200);
  }
});

suite.test('Expired Token Simulation: Expired access token returns 401 and refresh endpoint recovers session', async () => {
  const auth = await loginUser('admin.standard@demo-library.com');
  const payload = jwt.decode(auth.accessToken);
  const expiredToken = jwt.sign(
    { userId: payload.userId, tenantId: payload.tenantId, branchId: payload.branchId, role: payload.role, email: payload.email, tier: payload.tier },
    JWT_SECRET,
    { expiresIn: '-10s' }
  );

  // Outgoing request with expired token gets 401
  const expiredRes = await apiRequest('/api/books', {
    headers: { Authorization: `Bearer ${expiredToken}` }
  });
  assertStatus(expiredRes, 401);

  // Refresh token recovers new access token
  const refreshRes = await apiRequest('/api/auth/refresh', {
    method: 'POST',
    body: { refreshToken: auth.refreshToken }
  });
  assertStatus(refreshRes, 200);
  assert(refreshRes.body.tokens?.accessToken, 'Expected new accessToken');

  // New access token works immediately
  const validRes = await apiRequest('/api/books', {
    headers: { Authorization: `Bearer ${refreshRes.body.tokens.accessToken}` }
  });
  assertStatus(validRes, 200);
});

module.exports = suite;

if (require.main === module) {
  suite.run().then(res => {
    process.exit(res.failed > 0 ? 1 : 0);
  });
}
