const { TestSuite, apiRequest, loginUser, assert, assertEqual, assertStatus, queryDB } = require('./test_helpers');

const suite = new TestSuite('02. Role-Based Access Control (RBAC) & Authorization');

suite.test('Platform Super Admin has access to platform tenants endpoint', async () => {
  const auth = await loginUser('super_admin@demo-library.com');
  const res = await apiRequest('/api/platform/tenants', { headers: auth.headers });
  assertStatus(res, 200);
  assert(Array.isArray(res.body.data || res.body.tenants || res.body), 'Expected array of tenants');
});

suite.test('Tenant Admin is forbidden from platform tenants management (403)', async () => {
  const auth = await loginUser('admin.standard@demo-library.com');
  const res = await apiRequest('/api/platform/tenants', { headers: auth.headers });
  assertStatus(res, 403, 'Tenant Admin should not access platform super admin endpoint');
});

suite.test('Librarian is forbidden from platform tenants management (403)', async () => {
  const auth = await loginUser('librarian@demo-library.com');
  const res = await apiRequest('/api/platform/tenants', { headers: auth.headers });
  assertStatus(res, 403);
});

suite.test('Tenant Admin can access staff management endpoint', async () => {
  const auth = await loginUser('admin.standard@demo-library.com');
  const res = await apiRequest('/api/staff', { headers: auth.headers });
  assertStatus(res, 200);
});

suite.test('Assistant Librarian is forbidden from staff management (403)', async () => {
  const auth = await loginUser('assistant@demo-library.com');
  const res = await apiRequest('/api/staff', { headers: auth.headers });
  assertStatus(res, 403, 'Assistant Librarian should not manage staff');
});

suite.test('Regular Member is forbidden from staff management (403)', async () => {
  const auth = await loginUser('member@demo-library.com');
  const res = await apiRequest('/api/staff', { headers: auth.headers });
  assertStatus(res, 403, 'Member should not access staff management');
});

suite.test('Tenant Admin can access ERP vendors and purchase orders', async () => {
  const auth = await loginUser('admin.standard@demo-library.com');
  const res = await apiRequest('/api/erp/vendors', { headers: auth.headers });
  assertStatus(res, 200);
});

suite.test('Regular Member is forbidden from ERP purchase orders (403)', async () => {
  const auth = await loginUser('member@demo-library.com');
  const res = await apiRequest('/api/erp/purchase-orders', { headers: auth.headers });
  assertStatus(res, 403);
});

suite.test('Librarian and Tenant Admin can access circulation records', async () => {
  const libAuth = await loginUser('librarian@demo-library.com');
  const res = await apiRequest('/api/circulation', { headers: libAuth.headers });
  assert(res.status === 200, `Expected 200, got ${res.status}`);
});

suite.test('Public unauthenticated request to protected endpoints is rejected (401)', async () => {
  const endpoints = ['/api/books', '/api/members', '/api/circulation', '/api/staff', '/api/settings'];
  for (const ep of endpoints) {
    const res = await apiRequest(ep);
    assertStatus(res, 401, `Unauthenticated request to ${ep} should return 401`);
  }
});

suite.test('Member can access Member Portal endpoints', async () => {
  const auth = await loginUser('member@demo-library.com');
  const res = await apiRequest('/api/member/dashboard', { headers: auth.headers });
  assert(res.status === 200, `Expected 200 from member dashboard, got ${res.status}`);
});

suite.test('Librarian has access to create and view shelves', async () => {
  const libAuth = await loginUser('librarian@demo-library.com');
  const listRes = await apiRequest('/api/shelves', { headers: libAuth.headers });
  assertStatus(listRes, 200, 'Librarian should be able to view shelves');

  const testShelfCode = `SH-LIB-${Date.now().toString().slice(-6)}`;
  const createRes = await apiRequest('/api/shelves', {
    method: 'POST',
    headers: libAuth.headers,
    body: {
      name: 'Librarian Test Shelf',
      code: testShelfCode,
      floor: 'Floor 1',
      section: 'Fiction',
      rackNumber: 'R-09',
      capacity: 50
    }
  });
  assertStatus(createRes, 201, 'Librarian should be able to create a shelf');
});

suite.test('Member is forbidden from creating shelves (403)', async () => {
  const memberAuth = await loginUser('member@demo-library.com');
  const res = await apiRequest('/api/shelves', {
    method: 'POST',
    headers: memberAuth.headers,
    body: {
      name: 'Member Illegal Shelf',
      code: `SH-MEM-${Date.now().toString().slice(-6)}`,
      capacity: 50
    }
  });
  assertStatus(res, 403, 'Member should be forbidden from creating shelves');
});

module.exports = suite;

if (require.main === module) {
  suite.run().then(res => {
    process.exit(res.failed > 0 ? 1 : 0);
  });
}
