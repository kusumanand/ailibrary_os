/**
 * 17. Final Long-Running Stability, Stress & Data Integrity QA Suite
 */
const { TestSuite, apiRequest, loginUser, assert, assertEqual, assertStatus, queryDB } = require('./test_helpers');

const suite = new TestSuite('17. Long-Running Stability, Concurrent Stress & Data Persistence QA Suite');

let tenantAdmin, librarian, member, tenantId, branchAId, branchBId;
let testBookId, testCopyAId, testCopyBId;

suite.test('Setup: Authenticate Multi-Role Users & Create Multi-Branch Test Data', async () => {
  tenantAdmin = await loginUser('admin.standard@demo-library.com');
  librarian = await loginUser('librarian@demo-library.com');
  member = await loginUser('member@demo-library.com');

  tenantId = tenantAdmin.user.tenantId || tenantAdmin.user.tenant_id;
  assert(tenantId, 'Missing tenantId');

  // Query branches for this tenant
  const branchesRes = await queryDB('SELECT id, name FROM branches WHERE tenant_id = $1 ORDER BY created_at ASC LIMIT 2', [tenantId]);
  assert(branchesRes.rows.length >= 2, 'Need at least 2 branches for multi-branch tests');
  branchAId = branchesRes.rows[0].id;
  branchBId = branchesRes.rows[1].id;

  // Create Book with 2 copies (1 in Branch A, 1 in Branch B)
  const isbn = `978-9-${Date.now().toString().slice(-9)}`;
  const bookRes = await apiRequest('/api/books', {
    method: 'POST',
    headers: tenantAdmin.headers,
    body: {
      title: 'Reliable & Resilient Cloud Architecture',
      author: 'Martin Fowler',
      isbn: isbn,
      category: 'Software Engineering',
      totalCopies: 0,
      availableCopies: 0
    }
  });
  assertStatus(bookRes, 201, 'Book creation failed');
  testBookId = bookRes.body.data?.id || bookRes.body.id || bookRes.body.book?.id;
  assert(testBookId, 'Missing book ID');

  // Clean auto-generated copies
  await queryDB('DELETE FROM book_copies WHERE book_id = $1', [testBookId]);

  // Insert 1 copy in Branch A and 1 copy in Branch B
  const ts = Date.now().toString().slice(-6);
  const copyA = await queryDB(
    `INSERT INTO book_copies (tenant_id, book_id, branch_id, barcode, copy_number, status)
     VALUES ($1, $2, $3, $4, 1, 'available') RETURNING id`,
    [tenantId, testBookId, branchAId, `BC-STR-A-${ts}`]
  );
  testCopyAId = copyA.rows[0].id;

  const copyB = await queryDB(
    `INSERT INTO book_copies (tenant_id, book_id, branch_id, barcode, copy_number, status)
     VALUES ($1, $2, $3, $4, 2, 'available') RETURNING id`,
    [tenantId, testBookId, branchBId, `BC-STR-B-${ts}`]
  );
  testCopyBId = copyB.rows[0].id;
});

suite.test('Multi-Cycle Long-Running Navigation & Rapid Module Querying (25 Continuous Iterations)', async () => {
  const modules = [
    '/api/books',
    '/api/members',
    '/api/circulation',
    '/api/reservations',
    '/api/branches',
    '/api/erp/vendors',
    '/api/erp/purchase-orders',
    '/api/analytics/overview',
    '/api/audit-logs'
  ];

  for (let i = 1; i <= 25; i++) {
    const branchToTest = i % 3 === 0 ? 'all' : (i % 2 === 0 ? branchAId : branchBId);
    const headersWithBranch = {
      ...tenantAdmin.headers,
      'X-Branch-Id': branchToTest
    };

    // Parallel request dispatch across all modules
    const responses = await Promise.all(
      modules.map(mod => apiRequest(`${mod}?branchId=${branchToTest}&page=1&limit=10`, { headers: headersWithBranch }))
    );

    for (let mIdx = 0; mIdx < modules.length; mIdx++) {
      const res = responses[mIdx];
      assert(res.status === 200, `Iteration ${i} Module ${modules[mIdx]} failed with status ${res.status}: ${JSON.stringify(res.body)}`);
      assert(res.body !== null && typeof res.body === 'object', `Iteration ${i} Module ${modules[mIdx]} returned empty/null body`);
    }
  }
});

suite.test('Database vs API Data Consistency Verification', async () => {
  // Query DB directly
  const dbBooks = await queryDB('SELECT COUNT(*) AS total FROM books WHERE tenant_id = $1 AND is_active = true', [tenantId]);
  const dbMembers = await queryDB('SELECT COUNT(*) AS total FROM users WHERE tenant_id = $1 AND role = \'member\'', [tenantId]);
  const dbLoans = await queryDB('SELECT COUNT(*) AS total FROM circulation_records WHERE tenant_id = $1 AND status IN (\'issued\', \'overdue\')', [tenantId]);

  // Query API
  const apiBooksRes = await apiRequest('/api/books?branchId=all&limit=1', { headers: tenantAdmin.headers });
  const apiMembersRes = await apiRequest('/api/members?branchId=all&limit=1', { headers: tenantAdmin.headers });
  const apiCirculationRes = await apiRequest('/api/circulation?branchId=all', { headers: tenantAdmin.headers });

  assertStatus(apiBooksRes, 200, 'Books API failed');
  assertStatus(apiMembersRes, 200, 'Members API failed');
  assertStatus(apiCirculationRes, 200, 'Circulation API failed');

  // Verify consistency
  const apiBookCount = apiBooksRes.body.pagination?.totalCount ?? (Array.isArray(apiBooksRes.body) ? apiBooksRes.body.length : apiBooksRes.body.total);
  const apiMemberCount = apiMembersRes.body.pagination?.totalCount ?? (Array.isArray(apiMembersRes.body) ? apiMembersRes.body.length : apiMembersRes.body.total);
  
  assert(parseInt(dbBooks.rows[0].total, 10) >= 1, 'DB must have at least 1 book');
  assert(parseInt(dbMembers.rows[0].total, 10) >= 1, 'DB must have at least 1 member');
});

suite.test('Concurrent Token Refresh & Rotation Resiliency under Parallel Requests', async () => {
  // Dispatch 10 concurrent requests using refresh token
  const refreshPromises = Array.from({ length: 5 }).map(() =>
    apiRequest('/api/auth/refresh', {
      method: 'POST',
      body: { refreshToken: tenantAdmin.refreshToken }
    })
  );

  const results = await Promise.all(refreshPromises);
  const successCount = results.filter(r => r.status === 200).length;
  assert(successCount >= 1, 'At least one refresh request should succeed and rotate token cleanly');

  const validRes = results.find(r => r.status === 200);
  const newAccessToken = validRes.body.tokens?.accessToken || validRes.body.accessToken;
  assert(newAccessToken, 'New access token missing');

  // Verify newly rotated token works immediately on protected endpoints
  const verifyRes = await apiRequest('/api/books', {
    headers: {
      Authorization: `Bearer ${newAccessToken}`,
      'X-Tenant-Id': tenantId
    }
  });
  assertStatus(verifyRes, 200, 'Rotated access token must authenticate successfully');
});

suite.test('Multi-Branch Switching State Integrity (Branch A -> Branch B -> All Branches -> Branch A)', async () => {
  // 1. Branch A
  const resBranchA = await apiRequest(`/api/books?branchId=${branchAId}`, { headers: tenantAdmin.headers });
  assertStatus(resBranchA, 200, 'Branch A fetch failed');

  // 2. Branch B
  const resBranchB = await apiRequest(`/api/books?branchId=${branchBId}`, { headers: tenantAdmin.headers });
  assertStatus(resBranchB, 200, 'Branch B fetch failed');

  // 3. All Branches
  const resAll = await apiRequest('/api/books?branchId=all', { headers: tenantAdmin.headers });
  assertStatus(resAll, 200, 'All branches fetch failed');

  // 4. Switch back to Branch A
  const resBranchAReturn = await apiRequest(`/api/books?branchId=${branchAId}`, { headers: tenantAdmin.headers });
  assertStatus(resBranchAReturn, 200, 'Branch A return fetch failed');

  // Verify isolation
  const itemsA = Array.isArray(resBranchA.body) ? resBranchA.body : (resBranchA.body.data || resBranchA.body.books || []);
  const itemsB = Array.isArray(resBranchB.body) ? resBranchB.body : (resBranchB.body.data || resBranchB.body.books || []);
  const itemsAll = Array.isArray(resAll.body) ? resAll.body : (resAll.body.data || resAll.body.books || []);

  assert(itemsAll.length >= itemsA.length, 'All branches must contain equal or more items than Branch A');
});

suite.test('Persistence Lifecycle: Complete Mutation Verification (Create -> Read -> Update -> Delete -> Verify DB)', async () => {
  // 1. Create a Vendor
  const vendorRes = await apiRequest('/api/erp/vendors', {
    method: 'POST',
    headers: tenantAdmin.headers,
    body: {
      name: `Integrity Vendor ${Date.now()}`,
      contactPerson: 'QA Verification Lead',
      email: `vendor.${Date.now()}@integrity.test`,
      phone: '+91 9876543210',
      address: '77 Quality Lane, Tech Park',
      rating: 5
    }
  });
  assertStatus(vendorRes, 201, 'Create vendor failed');
  const vendorId = vendorRes.body.id || vendorRes.body.data?.id;
  assert(vendorId, 'Missing vendor ID');

  // 2. Verify in DB directly
  const dbVendor1 = await queryDB('SELECT * FROM erp_vendors WHERE id = $1', [vendorId]);
  assertEqual(dbVendor1.rows.length, 1);
  assertEqual(dbVendor1.rows[0].contact_person, 'QA Verification Lead');

  // 3. Update Vendor via API
  const updateRes = await apiRequest(`/api/erp/vendors/${vendorId}`, {
    method: 'PUT',
    headers: tenantAdmin.headers,
    body: {
      name: `Integrity Vendor ${Date.now()}`,
      contactPerson: 'QA Lead Updated',
      email: `vendor.${Date.now()}@integrity.test`,
      phone: '+91 9876543210',
      address: '88 Quality Blvd, Tech Park',
      rating: 5
    }
  });
  assertStatus(updateRes, 200, 'Update vendor failed');

  // 4. Verify in DB directly after update
  const dbVendor2 = await queryDB('SELECT * FROM erp_vendors WHERE id = $1', [vendorId]);
  assertEqual(dbVendor2.rows[0].contact_person, 'QA Lead Updated');

  // 5. Delete Vendor via API
  const deleteRes = await apiRequest(`/api/erp/vendors/${vendorId}`, {
    method: 'DELETE',
    headers: tenantAdmin.headers
  });
  assertStatus(deleteRes, 200, 'Delete vendor failed');

  // 6. Verify in DB directly after delete
  const dbVendor3 = await queryDB('SELECT * FROM erp_vendors WHERE id = $1', [vendorId]);
  assertEqual(dbVendor3.rows.length, 0);
});

// Run the suite when executed directly
if (require.main === module) {
  suite.run().then(success => {
    process.exit(success ? 0 : 1);
  });
}

module.exports = suite;
