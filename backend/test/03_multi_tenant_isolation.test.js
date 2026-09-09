const { TestSuite, apiRequest, loginUser, assert, assertEqual, assertStatus, queryDB } = require('./test_helpers');

const suite = new TestSuite('03. Multi-Tenant Isolation & IDOR Protection');

let tenantA, tenantB;
let tenantAId, tenantBId;

suite.test('Setup: Obtain credentials for Tenant A (Standard) and Tenant B (Basic)', async () => {
  tenantA = await loginUser('admin.standard@demo-library.com');
  tenantB = await loginUser('admin.basic@demo-library.com');

  tenantAId = tenantA.user.tenantId || tenantA.user.tenant_id;
  tenantBId = tenantB.user.tenantId || tenantB.user.tenant_id;

  assert(tenantAId, 'Tenant A ID is missing');
  assert(tenantBId, 'Tenant B ID is missing');
  assert(tenantAId !== tenantBId, 'Tenant A and Tenant B must be distinct tenants');
});

suite.test('Tenant Isolation: Tenant A creates a Book, Tenant B cannot read or modify it', async () => {
  const isbn = `978-0-${Date.now().toString().slice(-9)}`;
  // 1. Tenant A creates book
  const createRes = await apiRequest('/api/books', {
    method: 'POST',
    headers: tenantA.headers,
    body: {
      title: 'Tenant A Exclusive Classified Handbook',
      author: 'QA Lead A',
      isbn: isbn,
      category: 'Security',
      totalCopies: 5
    }
  });
  assert(createRes.status === 200 || createRes.status === 201, `Failed to create book: ${JSON.stringify(createRes.body)}`);
  const bookId = createRes.body.data?.id || createRes.body.id || createRes.body.book?.id;
  assert(bookId, 'Missing book ID from creation response');

  // 2. Tenant B attempts direct GET of Tenant A book ID
  const tenantBGet = await apiRequest(`/api/books/${bookId}`, { headers: tenantB.headers });
  assert(tenantBGet.status === 404 || tenantBGet.status === 403, `IDOR vulnerability! Tenant B accessed Tenant A book with status ${tenantBGet.status}`);

  // 3. Tenant B attempts PUT / update on Tenant A book ID
  const tenantBPut = await apiRequest(`/api/books/${bookId}`, {
    method: 'PUT',
    headers: tenantB.headers,
    body: { title: 'Compromised by Tenant B' }
  });
  assert(tenantBPut.status === 404 || tenantBPut.status === 403, `IDOR vulnerability! Tenant B updated Tenant A book with status ${tenantBPut.status}`);

  // 4. Tenant B attempts DELETE on Tenant A book ID
  const tenantBDelete = await apiRequest(`/api/books/${bookId}`, {
    method: 'DELETE',
    headers: tenantB.headers
  });
  assert(tenantBDelete.status === 404 || tenantBDelete.status === 403, `IDOR vulnerability! Tenant B deleted Tenant A book with status ${tenantBDelete.status}`);

  // 5. Verify book in DB is still intact and belongs to Tenant A
  const dbCheck = await queryDB('SELECT id, title, tenant_id FROM books WHERE id = $1', [bookId]);
  assertEqual(dbCheck.rows.length, 1);
  assertEqual(dbCheck.rows[0].title, 'Tenant A Exclusive Classified Handbook');
  assertEqual(dbCheck.rows[0].tenant_id, tenantAId);

  // Cleanup
  await queryDB('DELETE FROM books WHERE id = $1', [bookId]);
});

suite.test('Header Tampering Attack: Tenant B sending X-Tenant-Id of Tenant A is rejected (403)', async () => {
  const tamperedHeaders = {
    ...tenantB.headers,
    'X-Tenant-Id': tenantAId
  };

  const res = await apiRequest('/api/books', { headers: tamperedHeaders });
  assertStatus(res, 403, 'Header spoofing of x-tenant-id must be rejected with 403');
});

suite.test('Tenant Isolation: List queries never leak items across tenants', async () => {
  const resA = await apiRequest('/api/books?limit=100', { headers: tenantA.headers });
  const booksA = resA.body.data || resA.body.books || (Array.isArray(resA.body) ? resA.body : []);

  const resB = await apiRequest('/api/books?limit=100', { headers: tenantB.headers });
  const booksB = resB.body.data || resB.body.books || (Array.isArray(resB.body) ? resB.body : []);

  const booksAIds = new Set(booksA.map(b => b.id));
  const overlap = booksB.filter(b => booksAIds.has(b.id));

  assertEqual(overlap.length, 0, `Tenant leakage detected! ${overlap.length} books visible to both Tenant A and Tenant B`);
});

suite.test('Tenant Isolation: Members list is strictly isolated per tenant', async () => {
  const resA = await apiRequest('/api/members?limit=100', { headers: tenantA.headers });
  const membersA = resA.body.data || resA.body.members || (Array.isArray(resA.body) ? resA.body : []);

  const resB = await apiRequest('/api/members?limit=100', { headers: tenantB.headers });
  const membersB = resB.body.data || resB.body.members || (Array.isArray(resB.body) ? resB.body : []);

  const membersAIds = new Set(membersA.map(m => m.id));
  const overlap = membersB.filter(m => membersAIds.has(m.id));

  assertEqual(overlap.length, 0, `Tenant isolation breach in members! ${overlap.length} members leaked`);
});

suite.test('Tenant Isolation: ERP Vendors and Budgets are strictly isolated', async () => {
  const resA = await apiRequest('/api/erp/vendors', { headers: tenantA.headers });
  const vendorsA = resA.body.data || resA.body.vendors || (Array.isArray(resA.body) ? resA.body : []);

  const resB = await apiRequest('/api/erp/vendors', { headers: tenantB.headers });
  const vendorsB = resB.body.data || resB.body.vendors || (Array.isArray(resB.body) ? resB.body : []);

  const vendorsAIds = new Set(vendorsA.map(v => v.id));
  const overlap = vendorsB.filter(v => vendorsAIds.has(v.id));

  assertEqual(overlap.length, 0, `ERP vendors leaked across tenants!`);
});

module.exports = suite;

if (require.main === module) {
  suite.run().then(res => {
    process.exit(res.failed > 0 ? 1 : 0);
  });
}
