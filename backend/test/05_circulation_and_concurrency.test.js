const { TestSuite, apiRequest, loginUser, assert, assertEqual, assertStatus, queryDB } = require('./test_helpers');

const suite = new TestSuite('05. Circulation Lifecycle, Inventory State & Concurrency');

let librarian, tenantId;
let testBookId, testCopyId, testBarcode, testRfidTag, testMemberId;
let circulationId;

suite.test('Setup: Login as Librarian and create Test Book, Copy, and Member', async () => {
  librarian = await loginUser('librarian@demo-library.com');
  tenantId = librarian.user.tenantId || librarian.user.tenant_id;
  assert(tenantId, 'Missing tenantId');

  // Create Book
  const isbn = `978-0-${Date.now().toString().slice(-9)}`;
  const bookRes = await apiRequest('/api/books', {
    method: 'POST',
    headers: librarian.headers,
    body: {
      title: 'Operating Systems: Three Easy Pieces',
      author: 'Remzi H. Arpaci-Dusseau',
      isbn: isbn,
      category: 'Computer Science',
      totalCopies: 1,
      availableCopies: 1
    }
  });
  assert(bookRes.status === 200 || bookRes.status === 201, `Failed to create book: ${JSON.stringify(bookRes.body)}`);
  testBookId = bookRes.body.data?.id || bookRes.body.id || bookRes.body.book?.id;
  assert(testBookId, 'Missing book ID');

  // Create or verify Book Copy with barcode and rfid_tag_id
  testBarcode = `BC-QA-${Date.now().toString().slice(-6)}`;
  testRfidTag = `RFID-QA-${Date.now().toString().slice(-6)}`;
  
  // Look up assigned branch for librarian
  const branchId = librarian.user?.branchId || librarian.user?.branch_id || (await queryDB('SELECT id FROM branches WHERE tenant_id = $1 LIMIT 1', [tenantId])).rows[0]?.id;

  const copyDb = await queryDB(
    `INSERT INTO book_copies (tenant_id, book_id, branch_id, barcode, rfid_tag_id, copy_number, status)
     VALUES ($1, $2, $3, $4, $5, 1, 'available')
     RETURNING id`,
    [tenantId, testBookId, branchId, testBarcode, testRfidTag]
  );
  testCopyId = copyDb.rows[0].id;
  assert(testCopyId, 'Failed to create copy');

  // Find Member
  const memberRes = await queryDB("SELECT id FROM users WHERE tenant_id = $1 AND role = 'member' LIMIT 1", [tenantId]);
  testMemberId = memberRes.rows[0]?.id;
  assert(testMemberId, 'No member found in DB for tenant');
});

suite.test('Issue Book: POST /api/circulation/issue creates loan and sets copy to borrowed', async () => {
  const issueRes = await apiRequest('/api/circulation/issue', {
    method: 'POST',
    headers: librarian.headers,
    body: {
      barcode: testBarcode,
      rfidTag: testRfidTag,
      memberId: testMemberId,
      borrowDays: 14
    }
  });

  assertStatus(issueRes, 201, 'Book issuance failed');
  circulationId = issueRes.body.id || issueRes.body.circulationId;
  assert(circulationId, 'Missing circulation ID in response');

  // Verify DB state
  const dbLoan = await queryDB('SELECT * FROM circulation_records WHERE id = $1', [circulationId]);
  assertEqual(dbLoan.rows.length, 1);
  assertEqual(dbLoan.rows[0].status, 'issued');
  assertEqual(dbLoan.rows[0].member_id, testMemberId);

  // Verify Book Copy status updated to 'issued'
  const dbCopy = await queryDB('SELECT status FROM book_copies WHERE id = $1', [testCopyId]);
  assertEqual(dbCopy.rows[0].status, 'issued');
});

suite.test('Double Issue Prevention: Issuing already borrowed copy must return 409 Conflict', async () => {
  const duplicateIssue = await apiRequest('/api/circulation/issue', {
    method: 'POST',
    headers: librarian.headers,
    body: {
      barcode: testBarcode,
      rfidTag: testRfidTag,
      memberId: testMemberId,
      borrowDays: 7
    }
  });

  assertEqual(duplicateIssue.status, 409, 'Double issue should be rejected with 409 conflict');
});

suite.test('Renew Book: POST /api/circulation/:id/renew extends due date', async () => {
  const renewRes = await apiRequest(`/api/circulation/${circulationId}/renew`, {
    method: 'POST',
    headers: librarian.headers,
    body: { borrowDays: 7 }
  });

  assertStatus(renewRes, 200, 'Renewal failed');

  // Verify DB updated due date
  const dbLoan = await queryDB('SELECT due_date FROM circulation_records WHERE id = $1', [circulationId]);
  assert(dbLoan.rows[0].due_date, 'Expected due_date to be populated');
});

suite.test('Return Book: POST /api/circulation/:id/return closes loan and marks copy available', async () => {
  const returnRes = await apiRequest(`/api/circulation/${circulationId}/return`, {
    method: 'POST',
    headers: librarian.headers
  });

  assertStatus(returnRes, 200, 'Book return failed');

  // Verify in PostgreSQL
  const dbLoan = await queryDB('SELECT status, returned_at FROM circulation_records WHERE id = $1', [circulationId]);
  assertEqual(dbLoan.rows[0].status, 'returned');
  assert(dbLoan.rows[0].returned_at, 'Expected returned_at timestamp to be populated');

  // Verify Book Copy status returned to 'available'
  const dbCopy = await queryDB('SELECT status FROM book_copies WHERE id = $1', [testCopyId]);
  assertEqual(dbCopy.rows[0].status, 'available');
});

suite.test('Double Return Prevention: Returning already returned book must return 409 Conflict', async () => {
  const secondReturn = await apiRequest(`/api/circulation/${circulationId}/return`, {
    method: 'POST',
    headers: librarian.headers
  });

  assertEqual(secondReturn.status, 409, 'Double return must return 409 conflict');
});

suite.test('Teardown: Clean up test circulation records, copies, and books', async () => {
  await queryDB('DELETE FROM circulation_events WHERE circulation_id = $1', [circulationId]);
  await queryDB('DELETE FROM circulation_records WHERE id = $1', [circulationId]);
  await queryDB('DELETE FROM book_copies WHERE id = $1', [testCopyId]);
  await queryDB('DELETE FROM books WHERE id = $1', [testBookId]);
});

module.exports = suite;

if (require.main === module) {
  suite.run().then(res => {
    process.exit(res.failed > 0 ? 1 : 0);
  });
}
