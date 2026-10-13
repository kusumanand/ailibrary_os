const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { TestSuite, apiRequest, loginUser, assert, assertEqual, assertStatus, queryDB } = require('./test_helpers');

const suite = new TestSuite('15. Multi-Branch Architecture, Branch Isolation & Global Switching');

let testTenantId = null;
let branchAId = null;
let branchBId = null;
let tenantAdminAuth = null;
let librarianAAuth = null;
let librarianBAuth = null;

let bookAId = null;
let bookBId = null;
let copyABarcode = null;
let copyBBarcode = null;
let memberAId = null;
let memberBId = null;

suite.test('15.1 Setup: Create Multi-Branch Tenant with Branch A & Branch B', async () => {
  const stamp = Date.now();
  const tRes = await queryDB(
    `INSERT INTO tenants (name, subdomain, subscription_tier, is_active)
     VALUES ($1, $2, 'premium', true)
     RETURNING id`,
    [`MultiBranch Test Org ${stamp}`, `mborg${stamp}`]
  );
  testTenantId = tRes.rows[0].id;

  const bARes = await queryDB(
    `INSERT INTO branches (tenant_id, name, code, address, is_active)
     VALUES ($1, 'North Branch', 'MB-NORTH', '101 North St', true)
     RETURNING id`,
    [testTenantId]
  );
  branchAId = bARes.rows[0].id;

  const bBRes = await queryDB(
    `INSERT INTO branches (tenant_id, name, code, address, is_active)
     VALUES ($1, 'South Branch', 'MB-SOUTH', '202 South Ave', true)
     RETURNING id`,
    [testTenantId]
  );
  branchBId = bBRes.rows[0].id;

  const passHash = await bcrypt.hash('BranchTest@123', 10);

  // Tenant Admin
  const adminEmail = `admin.mb.${stamp}@test.com`;
  await queryDB(
    `INSERT INTO users (tenant_id, email, password_hash, full_name, role, is_active)
     VALUES ($1, $2, $3, 'MB Tenant Admin', 'tenant_admin', true)`,
    [testTenantId, adminEmail, passHash]
  );
  tenantAdminAuth = await loginUser(adminEmail, 'BranchTest@123');
  assert(tenantAdminAuth.accessToken, 'Created MB Tenant Admin login failed');

  // Librarian for Branch A
  const libAEmail = `lib.a.${stamp}@test.com`;
  await queryDB(
    `INSERT INTO users (tenant_id, branch_id, email, password_hash, full_name, role, is_active)
     VALUES ($1, $2, $3, $4, 'Librarian North', 'librarian', true)`,
    [testTenantId, branchAId, libAEmail, passHash]
  );
  librarianAAuth = await loginUser(libAEmail, 'BranchTest@123');
  assert(librarianAAuth.accessToken, 'Librarian North login failed');

  // Librarian for Branch B
  const libBEmail = `lib.b.${stamp}@test.com`;
  await queryDB(
    `INSERT INTO users (tenant_id, branch_id, email, password_hash, full_name, role, is_active)
     VALUES ($1, $2, $3, $4, 'Librarian South', 'librarian', true)`,
    [testTenantId, branchBId, libBEmail, passHash]
  );
  librarianBAuth = await loginUser(libBEmail, 'BranchTest@123');
  assert(librarianBAuth.accessToken, 'Librarian South login failed');
});

suite.test('15.2 Seed Inventory in Branch A vs Branch B', async () => {
  const stamp = Date.now();
  const shortStamp = String(stamp).slice(-6);

  // Create Book 1 with physical copies in Branch A
  const book1Res = await queryDB(
    `INSERT INTO books (tenant_id, isbn, title, author, category, is_active)
     VALUES ($1, $2, 'North Branch Novel', 'Author North', 'Fiction', true)
     RETURNING id`,
    [testTenantId, `97801111${shortStamp}`]
  );
  bookAId = book1Res.rows[0].id;
  copyABarcode = `BAR-NORTH-${shortStamp}`;

  await queryDB(
    `INSERT INTO book_copies (tenant_id, book_id, branch_id, barcode, copy_number, status, condition)
     VALUES ($1, $2, $3, $4, 1, 'available', 'new')`,
    [testTenantId, bookAId, branchAId, copyABarcode]
  );

  // Create Book 2 with physical copies in Branch B
  const book2Res = await queryDB(
    `INSERT INTO books (tenant_id, isbn, title, author, category, is_active)
     VALUES ($1, $2, 'South Branch Science', 'Author South', 'Science', true)
     RETURNING id`,
    [testTenantId, `97802222${shortStamp}`]
  );
  bookBId = book2Res.rows[0].id;
  copyBBarcode = `BAR-SOUTH-${shortStamp}`;

  await queryDB(
    `INSERT INTO book_copies (tenant_id, book_id, branch_id, barcode, copy_number, status, condition)
     VALUES ($1, $2, $3, $4, 1, 'available', 'new')`,
    [testTenantId, bookBId, branchBId, copyBBarcode]
  );
});

suite.test('15.3 Books Catalog Branch Isolation (X-Branch-Id Header & Query)', async () => {
  // Query with Branch A
  const resBranchA = await apiRequest('/api/books', {
    method: 'GET',
    headers: { ...tenantAdminAuth.headers, 'X-Branch-Id': branchAId }
  });
  assertStatus(resBranchA, 200);
  const booksA = Array.isArray(resBranchA.body) ? resBranchA.body : (resBranchA.body?.data || []);
  assert(booksA.some(b => b.id === bookAId), 'Branch A must include Book A');
  assert(!booksA.some(b => b.id === bookBId), 'Branch A must NOT include Book B which only exists in Branch B');

  // Query with Branch B
  const resBranchB = await apiRequest('/api/books', {
    method: 'GET',
    headers: { ...tenantAdminAuth.headers, 'X-Branch-Id': branchBId }
  });
  assertStatus(resBranchB, 200);
  const booksB = Array.isArray(resBranchB.body) ? resBranchB.body : (resBranchB.body?.data || []);
  assert(booksB.some(b => b.id === bookBId), 'Branch B must include Book B');
  assert(!booksB.some(b => b.id === bookAId), 'Branch B must NOT include Book A');

  // Query All Branches (No header)
  const resAll = await apiRequest('/api/books', {
    method: 'GET',
    headers: tenantAdminAuth.headers
  });
  assertStatus(resAll, 200);
  const booksAll = Array.isArray(resAll.body) ? resAll.body : (resAll.body?.data || []);
  assert(booksAll.some(b => b.id === bookAId) && booksAll.some(b => b.id === bookBId), 'All branches view must aggregate books');
});

suite.test('15.4 Book Catalog Dashboard Metrics Branch Isolation', async () => {
  const resA = await apiRequest('/api/books/dashboard', {
    method: 'GET',
    headers: { ...tenantAdminAuth.headers, 'X-Branch-Id': branchAId }
  });
  assertStatus(resA, 200);
  assertEqual(resA.body.totalCopies, 1, 'Branch A totalCopies must be 1');

  const resB = await apiRequest('/api/books/dashboard', {
    method: 'GET',
    headers: { ...tenantAdminAuth.headers, 'X-Branch-Id': branchBId }
  });
  assertStatus(resB, 200);
  assertEqual(resB.body.totalCopies, 1, 'Branch B totalCopies must be 1');

  const resAll = await apiRequest('/api/books/dashboard', {
    method: 'GET',
    headers: tenantAdminAuth.headers
  });
  assertStatus(resAll, 200);
  assert(resAll.body.totalCopies >= 2, 'All branches totalCopies must be at least 2');
});

suite.test('15.5 Member Management Branch Isolation', async () => {
  const stamp = Date.now();
  const passHash = await bcrypt.hash('Member@123', 10);

  // Member in Branch A
  const mARes = await queryDB(
    `INSERT INTO users (tenant_id, branch_id, email, password_hash, full_name, role, is_active)
     VALUES ($1, $2, $3, $4, 'Member North', 'member', true)
     RETURNING id`,
    [testTenantId, branchAId, `mem.a.${stamp}@test.com`, passHash]
  );
  memberAId = mARes.rows[0].id;

  // Member in Branch B
  const mBRes = await queryDB(
    `INSERT INTO users (tenant_id, branch_id, email, password_hash, full_name, role, is_active)
     VALUES ($1, $2, $3, $4, 'Member South', 'member', true)
     RETURNING id`,
    [testTenantId, branchBId, `mem.b.${stamp}@test.com`, passHash]
  );
  memberBId = mBRes.rows[0].id;

  // Query Members for Branch A
  const resA = await apiRequest('/api/members', {
    method: 'GET',
    headers: { ...tenantAdminAuth.headers, 'X-Branch-Id': branchAId }
  });
  assertStatus(resA, 200);
  const listA = resA.body.data || resA.body;
  assert(listA.some(m => m.id === memberAId), 'Branch A members must include Member North');
  assert(!listA.some(m => m.id === memberBId), 'Branch A members must NOT include Member South');

  // Query Members for Branch B
  const resB = await apiRequest('/api/members', {
    method: 'GET',
    headers: { ...tenantAdminAuth.headers, 'X-Branch-Id': branchBId }
  });
  assertStatus(resB, 200);
  const listB = resB.body.data || resB.body;
  assert(listB.some(m => m.id === memberBId), 'Branch B members must include Member South');
  assert(!listB.some(m => m.id === memberAId), 'Branch B members must NOT include Member North');
});

suite.test('15.6 Circulation Desk & Analytics Overview Branch Isolation', async () => {
  // Issue Book A in Branch A to Member A
  const copyRes = await queryDB(`SELECT id FROM book_copies WHERE barcode = $1`, [copyABarcode]);
  const copyId = copyRes.rows[0].id;

  await queryDB(
    `INSERT INTO circulation_records (tenant_id, branch_id, copy_id, member_id, issued_by, status, due_date)
     VALUES ($1, $2, $3, $4, $5, 'issued', CURRENT_DATE + INTERVAL '14 days')`,
    [testTenantId, branchAId, copyId, memberAId, tenantAdminAuth.user.id]
  );

  // Analytics Overview for Branch A
  const resA = await apiRequest('/api/analytics/overview?dateRange=all_time', {
    method: 'GET',
    headers: { ...tenantAdminAuth.headers, 'X-Branch-Id': branchAId }
  });
  assertStatus(resA, 200);
  assertEqual(resA.body.dailyIssues, 1, 'Branch A must have 1 active issue');
  assertEqual(resA.body.activeLoans, 1, 'Branch A must have 1 active loan');

  // Analytics Overview for Branch B
  const resB = await apiRequest('/api/analytics/overview?dateRange=all_time', {
    method: 'GET',
    headers: { ...tenantAdminAuth.headers, 'X-Branch-Id': branchBId }
  });
  assertStatus(resB, 200);
  assertEqual(resB.body.dailyIssues, 0, 'Branch B must have 0 issues');
  assertEqual(resB.body.activeLoans, 0, 'Branch B must have 0 active loans');
});

suite.test('15.7 Guest Management Desk Branch Isolation', async () => {
  const stamp = Date.now();

  // Create Guest in Branch A
  await queryDB(
    `INSERT INTO guest_visitors (tenant_id, branch_id, full_name, email, phone, guest_code, purpose_of_visit, status)
     VALUES ($1, $2, 'Guest North', $3, '9876543210', $4, 'Research', 'active')`,
    [testTenantId, branchAId, `guest.a.${stamp}@test.com`, `G-NORTH-${stamp}`]
  );

  // Create Guest in Branch B
  await queryDB(
    `INSERT INTO guest_visitors (tenant_id, branch_id, full_name, email, phone, guest_code, purpose_of_visit, status)
     VALUES ($1, $2, 'Guest South', $3, '9876543211', $4, 'Reading', 'active')`,
    [testTenantId, branchBId, `guest.b.${stamp}@test.com`, `G-SOUTH-${stamp}`]
  );

  // Fetch visitors for Branch A
  const resA = await apiRequest('/api/guest-management/visitors', {
    method: 'GET',
    headers: { ...tenantAdminAuth.headers, 'X-Branch-Id': branchAId }
  });
  assertStatus(resA, 200);
  assert(resA.body.visitors.some(v => v.full_name === 'Guest North'), 'Branch A guests must include Guest North');
  assert(!resA.body.visitors.some(v => v.full_name === 'Guest South'), 'Branch A guests must NOT include Guest South');

  // Fetch visitors for Branch B
  const resB = await apiRequest('/api/guest-management/visitors', {
    method: 'GET',
    headers: { ...tenantAdminAuth.headers, 'X-Branch-Id': branchBId }
  });
  assertStatus(resB, 200);
  assert(resB.body.visitors.some(v => v.full_name === 'Guest South'), 'Branch B guests must include Guest South');
  assert(!resB.body.visitors.some(v => v.full_name === 'Guest North'), 'Branch B guests must NOT include Guest North');
});

suite.test('15.8 Staff Security Lock: Branch Librarian cannot access other branches', async () => {
  // Librarian A is assigned to Branch A. Attempting to pass Branch B header must be blocked with 403
  const resLibASpoof = await apiRequest('/api/books', {
    method: 'GET',
    headers: { ...librarianAAuth.headers, 'X-Branch-Id': branchBId }
  });
  assertStatus(resLibASpoof, 403);
  assertEqual(resLibASpoof.body.code, 'FORBIDDEN_BRANCH_ACCESS', 'Must return FORBIDDEN_BRANCH_ACCESS code');

  // Normal request by Librarian A returns their assigned Branch A books
  const resLibA = await apiRequest('/api/books', {
    method: 'GET',
    headers: librarianAAuth.headers
  });
  assertStatus(resLibA, 200);
  const books = Array.isArray(resLibA.body) ? resLibA.body : (resLibA.body?.data || []);
  assert(books.some(b => b.id === bookAId), 'Branch A Librarian must see Branch A books');
  assert(!books.some(b => b.id === bookBId), 'Branch A Librarian must NEVER see Branch B books');
});

suite.test('15.9 Cross-Tenant Branch Spoofing Rejection', async () => {
  const stamp = Date.now();
  // Create another tenant with a branch
  const otherTenantRes = await queryDB(
    `INSERT INTO tenants (name, subdomain, subscription_tier, is_active)
     VALUES ($1, $2, 'basic', true)
     RETURNING id`,
    [`Alien Org ${stamp}`, `alienorg${stamp}`]
  );
  const otherTenantId = otherTenantRes.rows[0].id;
  const otherBranchRes = await queryDB(
    `INSERT INTO branches (tenant_id, name, code, is_active)
     VALUES ($1, 'Alien Branch', $2, true)
     RETURNING id`,
    [otherTenantId, `AL-${String(stamp).slice(-4)}`]
  );
  const alienBranchId = otherBranchRes.rows[0].id;

  // Tenant Admin attempts to supply a branch belonging to another tenant
  const resSpoofed = await apiRequest('/api/books', {
    method: 'GET',
    headers: { ...tenantAdminAuth.headers, 'X-Branch-Id': alienBranchId }
  });
  assertStatus(resSpoofed, 403);
  assertEqual(resSpoofed.body.code, 'FORBIDDEN_BRANCH_ACCESS', 'Must return FORBIDDEN_BRANCH_ACCESS code for foreign branch');
});

suite.test('15.10 Advanced Search & CSV Exports Branch Filter Compliance', async () => {
  // Advanced Search with Branch A
  const searchRes = await apiRequest(`/api/search?q=Branch&branchId=${branchAId}`, {
    method: 'GET',
    headers: tenantAdminAuth.headers
  });
  assertStatus(searchRes, 200);
  assert(searchRes.body.results.some(b => b.id === bookAId), 'Search in Branch A must return Book A');
  assert(!searchRes.body.results.some(b => b.id === bookBId), 'Search in Branch A must NOT return Book B');

  // CSV Export for Books in Branch A
  const csvRes = await apiRequest(`/api/analytics/export/csv?report=books&branchId=${branchAId}`, {
    method: 'GET',
    headers: tenantAdminAuth.headers
  });
  assertStatus(csvRes, 200);
  assert(csvRes.rawText.includes('North Branch Novel'), 'CSV export must include Branch A novel');
  assert(!csvRes.rawText.includes('South Branch Science'), 'CSV export for Branch A must NOT include Branch B books');
});

suite.test('15.11 Member Branch Lockdown: Automatic Scoping & Spoofing/All-Branches Rejection', async () => {
  const stamp = Date.now();
  const passHash = await bcrypt.hash('BranchTest@123', 10);
  const memEmailA = `member.lock.a.${stamp}@test.com`;

  // Create Member assigned to Branch A
  const mRes = await queryDB(
    `INSERT INTO users (tenant_id, branch_id, email, password_hash, full_name, role, is_active)
     VALUES ($1, $2, $3, $4, 'Member Lock A', 'member', true)
     RETURNING id`,
    [testTenantId, branchAId, memEmailA, passHash]
  );
  const lockMemberAId = mRes.rows[0].id;

  // Authenticate Member A
  const memberAuth = await loginUser(memEmailA, 'BranchTest@123');
  assert(memberAuth.accessToken, 'Member A login failed');
  assertEqual(memberAuth.user.branch_id, branchAId, 'Member session must reflect assigned branch A');

  // 1. Member requests catalog without passing any branch header -> automatically scoped to Branch A
  const booksRes = await apiRequest('/api/books', {
    method: 'GET',
    headers: memberAuth.headers
  });
  assertStatus(booksRes, 200);
  const books = Array.isArray(booksRes.body) ? booksRes.body : (booksRes.body?.data || []);
  assert(books.some(b => b.id === bookAId), 'Member must see books from assigned Branch A');
  assert(!books.some(b => b.id === bookBId), 'Member must NOT see books from Branch B');

  // 2. Member attempts to request Branch B via header -> rejected with 403 FORBIDDEN_BRANCH_ACCESS
  const spoofHeaderRes = await apiRequest('/api/books', {
    method: 'GET',
    headers: { ...memberAuth.headers, 'X-Branch-Id': branchBId }
  });
  assertStatus(spoofHeaderRes, 403);
  assertEqual(spoofHeaderRes.body.code, 'FORBIDDEN_BRANCH_ACCESS', 'Must reject cross-branch header spoofing');

  // 3. Member attempts to request Branch B via query param -> rejected with 403 FORBIDDEN_BRANCH_ACCESS
  const spoofQueryRes = await apiRequest(`/api/books?branchId=${branchBId}`, {
    method: 'GET',
    headers: memberAuth.headers
  });
  assertStatus(spoofQueryRes, 403);
  assertEqual(spoofQueryRes.body.code, 'FORBIDDEN_BRANCH_ACCESS', 'Must reject cross-branch query param spoofing');

  // 4. Member attempts to request All Branches (?branchId=all) -> rejected with 403 FORBIDDEN_BRANCH_ACCESS
  const allBranchesRes = await apiRequest('/api/books?branchId=all', {
    method: 'GET',
    headers: memberAuth.headers
  });
  assertStatus(allBranchesRes, 403);
  assertEqual(allBranchesRes.body.code, 'FORBIDDEN_BRANCH_ACCESS', 'Must reject All Branches access for member');

  // 5. Member Dashboard automatically loads assigned branch data
  const dashRes = await apiRequest('/api/dashboard', {
    method: 'GET',
    headers: memberAuth.headers
  });
  assertStatus(dashRes, 200);
  assertEqual(dashRes.body.role, 'member', 'Dashboard must return member role');
  assert(dashRes.body.member, 'Dashboard must contain member telemetry data');

  // 6. Tenant Admin can still switch between Branch A, Branch B, and All Branches freely
  const adminResA = await apiRequest('/api/books', {
    method: 'GET',
    headers: { ...tenantAdminAuth.headers, 'X-Branch-Id': branchAId }
  });
  assertStatus(adminResA, 200);

  const adminResAll = await apiRequest('/api/books', {
    method: 'GET',
    headers: tenantAdminAuth.headers
  });
  assertStatus(adminResAll, 200);
});

if (require.main === module) {
  suite.run();
}

module.exports = suite;
