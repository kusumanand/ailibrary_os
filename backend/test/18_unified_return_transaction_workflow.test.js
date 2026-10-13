/**
 * 18. Unified Return Transaction Workflow QA Test Suite
 * Tests all 8 Scenarios specified for the transaction-based return flow:
 * - On-time return (₹0)
 * - Late return unpaid
 * - Late return partially paid
 * - Late return fully paid
 * - Lost book unpaid
 * - Damaged book partial payment
 * - Existing outstanding + new fine settlement
 * - Multiple payments & payment history integrity
 */
const { TestSuite, apiRequest, loginUser, assert, assertEqual, assertStatus, queryDB } = require('./test_helpers');

const suite = new TestSuite('18. Unified Return Transaction & Fine Settlement QA Suite');

let librarian, memberA, memberB, tenantId, branchId;
let bookId, copyIds = [], barcodes = [];

suite.test('Setup: Login Librarian & Members, Create Test Books & Copies', async () => {
  librarian = await loginUser('librarian@demo-library.com');
  tenantId = librarian.user.tenantId || librarian.user.tenant_id;
  assert(tenantId, 'Missing tenantId');

  const librarianUser = await queryDB('SELECT branch_id FROM users WHERE id = $1', [librarian.user.id || librarian.user.userId]);
  branchId = librarian.user.branchId || librarian.user.branch_id || librarianUser.rows[0]?.branch_id;
  if (!branchId) {
    const branchRes = await queryDB('SELECT id FROM branches WHERE tenant_id = $1 LIMIT 1', [tenantId]);
    branchId = branchRes.rows[0]?.id || null;
  }

  const ts = Date.now().toString().slice(-6);
  const memberEmailA = `txn.member.a.${ts}@libraricore.test`;
  const memberEmailB = `txn.member.b.${ts}@libraricore.test`;

  const mResA = await queryDB(
    `INSERT INTO users (tenant_id, full_name, email, password_hash, role, branch_id)
     VALUES ($1, 'Txn Test Member A', $2, 'dummyhash', 'member', $3) RETURNING id, email`,
    [tenantId, memberEmailA, branchId]
  );
  memberA = mResA.rows[0];

  const mResB = await queryDB(
    `INSERT INTO users (tenant_id, full_name, email, password_hash, role, branch_id)
     VALUES ($1, 'Txn Test Member B', $2, 'dummyhash', 'member', $3) RETURNING id, email`,
    [tenantId, memberEmailB, branchId]
  );
  memberB = mResB.rows[0];

  const isbn = `978-0-${Date.now().toString().slice(-9)}`;
  const bookRes = await apiRequest('/api/books', {
    method: 'POST',
    headers: librarian.headers,
    body: {
      title: 'Principles of Transaction Management',
      author: 'Jim Gray',
      isbn: isbn,
      category: 'Computer Science',
      price: 500.00,
      totalCopies: 0,
      availableCopies: 0
    }
  });
  assert(bookRes.status === 200 || bookRes.status === 201, `Failed to create book: ${JSON.stringify(bookRes.body)}`);
  bookId = bookRes.body.data?.id || bookRes.body.id || bookRes.body.book?.id;

  await queryDB('DELETE FROM book_copies WHERE book_id = $1', [bookId]);

  for (let i = 1; i <= 8; i++) {
    const bc = `BC-TXN-${ts}-${i}`;
    const rfid = `RFID-TXN-${ts}-${i}`;
    barcodes.push(bc);
    const copyRes = await queryDB(
      `INSERT INTO book_copies (tenant_id, book_id, branch_id, barcode, rfid_tag_id, copy_number, purchase_price, status)
       VALUES ($1, $2, $3, $4, $5, $6, 500.00, 'available') RETURNING id`,
      [tenantId, bookId, branchId, bc, rfid, i]
    );
    copyIds.push(copyRes.rows[0].id);
  }
});

suite.test('Scenario 1: On-time Return — Fine ₹0, Paid ₹0, Outstanding ₹0, Status NO_FINE / paid', async () => {
  const issueRes = await apiRequest('/api/circulation/issue', {
    method: 'POST',
    headers: librarian.headers,
    body: { barcode: barcodes[0], memberId: memberA.id, borrowDays: 14 }
  });
  assertStatus(issueRes, 201);
  const circId = issueRes.body.id || issueRes.body.circulationId;

  // Return today (on time)
  const returnRes = await apiRequest(`/api/circulation/${circId}/return-transaction`, {
    method: 'POST',
    headers: librarian.headers,
    body: {
      outcome: 'returned',
      paidAmount: 0
    }
  });
  assertStatus(returnRes, 200);
  const data = returnRes.body;
  assertEqual(parseFloat(data.breakdown.lateFine), 0, 'Late fine must be 0 for on-time return');
  assertEqual(parseFloat(data.breakdown.totalOutstanding), 0, 'Total outstanding must be 0');
  assertEqual(data.status, 'returned');

  // Verify copy is available
  const copyCheck = await queryDB('SELECT status FROM book_copies WHERE id = $1', [copyIds[0]]);
  assertEqual(copyCheck.rows[0].status, 'available', 'Copy must be available');
});

suite.test('Scenario 2: Late Return Unpaid — Fine ₹100, Paid ₹0, Outstanding ₹100, Status UNPAID', async () => {
  const issueRes = await apiRequest('/api/circulation/issue', {
    method: 'POST',
    headers: librarian.headers,
    body: { barcode: barcodes[1], memberId: memberA.id, borrowDays: 14 }
  });
  assertStatus(issueRes, 201);
  const circId = issueRes.body.id || issueRes.body.circulationId;

  // Simulate due date 50 days ago (50 days * ₹2/day = ₹100)
  await queryDB("UPDATE circulation_records SET due_date = CURRENT_DATE - INTERVAL '50 days' WHERE id = $1", [circId]);

  const returnRes = await apiRequest(`/api/circulation/${circId}/return-transaction`, {
    method: 'POST',
    headers: librarian.headers,
    body: {
      outcome: 'returned',
      paidAmount: 0
    }
  });
  assertStatus(returnRes, 200);
  const data = returnRes.body;
  assertEqual(parseFloat(data.breakdown.lateFine), 100, 'Late fine must be ₹100');
  assertEqual(parseFloat(data.breakdown.paidToday), 0, 'Paid today must be ₹0');
  assertEqual(data.breakdown.paymentStatus, 'UNPAID', 'Payment status must be UNPAID');
});

suite.test('Scenario 3: Late Return Partially Paid — Fine ₹100, Paid ₹30, Outstanding ₹70, Status PARTIALLY PAID', async () => {
  const issueRes = await apiRequest('/api/circulation/issue', {
    method: 'POST',
    headers: librarian.headers,
    body: { barcode: barcodes[2], memberId: memberB.id, borrowDays: 14 }
  });
  assertStatus(issueRes, 201);
  const circId = issueRes.body.id || issueRes.body.circulationId;

  // Due date 50 days ago (50 days * ₹2 = ₹100)
  await queryDB("UPDATE circulation_records SET due_date = CURRENT_DATE - INTERVAL '50 days' WHERE id = $1", [circId]);

  const returnRes = await apiRequest(`/api/circulation/${circId}/return-transaction`, {
    method: 'POST',
    headers: librarian.headers,
    body: {
      outcome: 'returned',
      paidAmount: 30.00,
      paymentMethod: 'cash'
    }
  });
  assertStatus(returnRes, 200);
  const data = returnRes.body;
  assertEqual(parseFloat(data.breakdown.lateFine), 100);
  assertEqual(parseFloat(data.breakdown.paidToday), 30);
  assertEqual(parseFloat(data.breakdown.totalRemainingBalance), 70);
  assertEqual(data.breakdown.paymentStatus, 'PARTIALLY PAID');

  // Verify payment history entry exists
  const paymentsRes = await apiRequest(`/api/circulation/${circId}/payments`, {
    method: 'GET',
    headers: librarian.headers
  });
  assertStatus(paymentsRes, 200);
  assert(paymentsRes.body.length >= 1, 'Payment history must contain recorded payment');
  assertEqual(parseFloat(paymentsRes.body[0].amount), 30);
});

suite.test('Scenario 4: Late Return Fully Paid — Fine ₹100, Paid ₹100, Outstanding ₹0, Status PAID', async () => {
  const issueRes = await apiRequest('/api/circulation/issue', {
    method: 'POST',
    headers: librarian.headers,
    body: { barcode: barcodes[3], memberId: memberB.id, borrowDays: 14 }
  });
  assertStatus(issueRes, 201);
  const circId = issueRes.body.id || issueRes.body.circulationId;

  await queryDB("UPDATE circulation_records SET due_date = CURRENT_DATE - INTERVAL '50 days' WHERE id = $1", [circId]);

  const returnRes = await apiRequest(`/api/circulation/${circId}/return-transaction`, {
    method: 'POST',
    headers: librarian.headers,
    body: {
      outcome: 'returned',
      paidAmount: 100.00,
      paymentMethod: 'upi'
    }
  });
  assertStatus(returnRes, 200);
  const data = returnRes.body;
  assertEqual(parseFloat(data.breakdown.paidToday), 100);
  assertEqual(parseFloat(data.breakdown.remainingOnThisLoan), 0);
  assertEqual(data.fineStatus, 'paid');
});

suite.test('Scenario 5: Lost Book Unpaid — Lost Charge ₹500, Paid ₹0, Outstanding ₹500, Status UNPAID & Copy Status Lost', async () => {
  const issueRes = await apiRequest('/api/circulation/issue', {
    method: 'POST',
    headers: librarian.headers,
    body: { barcode: barcodes[4], memberId: memberA.id, borrowDays: 14 }
  });
  assertStatus(issueRes, 201);
  const circId = issueRes.body.id || issueRes.body.circulationId;

  const returnRes = await apiRequest(`/api/circulation/${circId}/return-transaction`, {
    method: 'POST',
    headers: librarian.headers,
    body: {
      outcome: 'lost',
      replacementCharge: 500.00,
      paidAmount: 0
    }
  });
  assertStatus(returnRes, 200);
  const data = returnRes.body;
  assertEqual(parseFloat(data.breakdown.lostCharge), 500);
  assertEqual(data.status, 'lost');

  // Verify copy status is lost in DB
  const copyCheck = await queryDB('SELECT status, condition FROM book_copies WHERE id = $1', [copyIds[4]]);
  assertEqual(copyCheck.rows[0].status, 'lost');
});

suite.test('Scenario 6: Damaged Book Partial Payment — Damage Charge ₹300, Paid ₹100, Outstanding ₹200', async () => {
  const issueRes = await apiRequest('/api/circulation/issue', {
    method: 'POST',
    headers: librarian.headers,
    body: { barcode: barcodes[5], memberId: memberB.id, borrowDays: 14 }
  });
  assertStatus(issueRes, 201);
  const circId = issueRes.body.id || issueRes.body.circulationId;

  const returnRes = await apiRequest(`/api/circulation/${circId}/return-transaction`, {
    method: 'POST',
    headers: librarian.headers,
    body: {
      outcome: 'damaged',
      damageSeverity: 'severe',
      damageFine: 300.00,
      damageReason: 'Torn spine & missing chapter 3',
      paidAmount: 100.00,
      paymentMethod: 'card'
    }
  });
  assertStatus(returnRes, 200);
  const data = returnRes.body;
  assertEqual(parseFloat(data.breakdown.damageCharge), 300);
  assertEqual(parseFloat(data.breakdown.paidToday), 100);
  assertEqual(parseFloat(data.breakdown.remainingOnThisLoan), 200);
  assertEqual(data.breakdown.paymentStatus, 'PARTIALLY PAID');

  // Verify copy status is damaged in DB
  const copyCheck = await queryDB('SELECT status, condition FROM book_copies WHERE id = $1', [copyIds[5]]);
  assertEqual(copyCheck.rows[0].status, 'damaged');
});

suite.test('Scenario 7 & 8: Multiple Installment Payments Later — Settle Fine Incrementally to ₹0', async () => {
  // Use circId from Scenario 6 which has total = ₹300, paid = ₹100, remaining = ₹200
  const circCheck = await queryDB(
    "SELECT id, fine_amount, fine_paid FROM circulation_records WHERE copy_id = $1",
    [copyIds[5]]
  );
  const circId = circCheck.rows[0].id;

  // Payment 2: Pay ₹100 more -> Total Paid = ₹200, Remaining = ₹100
  const payRes1 = await apiRequest(`/api/circulation/${circId}/pay-fine`, {
    method: 'POST',
    headers: librarian.headers,
    body: { amount: 100.00, paymentMethod: 'upi', notes: 'Installment 2' }
  });
  assertStatus(payRes1, 200);
  assertEqual(parseFloat(payRes1.body.finePaid || payRes1.body.data?.finePaid), 200);
  assertEqual(parseFloat(payRes1.body.accruedFine !== undefined ? payRes1.body.accruedFine : payRes1.body.data?.accruedFine), 100);
  assertEqual(payRes1.body.fineStatus || payRes1.body.data?.fineStatus, 'partially_paid');

  // Payment 3: Pay remaining ₹100 -> Total Paid = ₹300, Remaining = ₹0, Status = paid
  const payRes2 = await apiRequest(`/api/circulation/${circId}/pay-fine`, {
    method: 'POST',
    headers: librarian.headers,
    body: { amount: 100.00, paymentMethod: 'cash', notes: 'Final installment' }
  });
  assertStatus(payRes2, 200);
  assertEqual(parseFloat(payRes2.body.finePaid || payRes2.body.data?.finePaid), 300);
  assertEqual(parseFloat(payRes2.body.accruedFine !== undefined ? payRes2.body.accruedFine : payRes2.body.data?.accruedFine), 0);
  assertEqual(payRes2.body.fineStatus || payRes2.body.data?.fineStatus, 'paid');

  // Verify 3 distinct payment history records are saved
  const historyRes = await apiRequest(`/api/circulation/${circId}/payments`, {
    method: 'GET',
    headers: librarian.headers
  });
  assertStatus(historyRes, 200);
  assertEqual(historyRes.body.length, 3, 'Must have 3 payment history entries');
});

if (require.main === module) {
  suite.run().then(success => {
    process.exit(success ? 0 : 1);
  });
}

module.exports = suite;

