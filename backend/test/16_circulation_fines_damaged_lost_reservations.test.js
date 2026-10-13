/**
 * 16. Circulation Fines, Damaged/Lost Books & Reservation Allocation Test Suite
 */
const { TestSuite, apiRequest, loginUser, assert, assertEqual, assertStatus, queryDB } = require('./test_helpers');

const suite = new TestSuite('16. Circulation Fines, Damaged/Lost Books & Reservation Holds QA Suite');

let librarian, memberA, memberB, tenantId, branchId;
let bookAId, copyA1Id, copyA2Id, copyA3Id, barcodeA1, barcodeA2, barcodeA3, rfidA1, rfidA2, rfidA3;
let loanDamagedId, loanLostId, loanHoldId;

suite.test('Setup: Login Librarian & Members, Create Test Book & Copies', async () => {
  librarian = await loginUser('librarian@demo-library.com');
  tenantId = librarian.user.tenantId || librarian.user.tenant_id;
  assert(tenantId, 'Missing tenantId');

  // Look up librarian's assigned branch to ensure branch matching
  const librarianUser = await queryDB('SELECT branch_id FROM users WHERE id = $1', [librarian.user.id || librarian.user.userId]);
  branchId = librarian.user.branchId || librarian.user.branch_id || librarianUser.rows[0]?.branch_id;
  if (!branchId) {
    const branchRes = await queryDB('SELECT id FROM branches WHERE tenant_id = $1 LIMIT 1', [tenantId]);
    branchId = branchRes.rows[0]?.id || null;
  }

  // Find 2 distinct members in this tenant
  const membersRes = await queryDB("SELECT id, email FROM users WHERE tenant_id = $1 AND role = 'member' LIMIT 2", [tenantId]);
  assert(membersRes.rows.length >= 2, 'Need at least 2 members for testing');
  memberA = membersRes.rows[0];
  memberB = membersRes.rows[1];

  // Create Book A with 0 auto-generated copies so our 3 explicit test copies control availability
  const isbn = `978-7-${Date.now().toString().slice(-9)}`;
  const bookRes = await apiRequest('/api/books', {
    method: 'POST',
    headers: librarian.headers,
    body: {
      title: 'Advanced Distributed Systems & Fault Tolerance',
      author: 'Leslie Lamport',
      isbn: isbn,
      category: 'Computer Science',
      totalCopies: 0,
      availableCopies: 0
    }
  });
  assert(bookRes.status === 200 || bookRes.status === 201, `Failed to create book: ${JSON.stringify(bookRes.body)}`);
  bookAId = bookRes.body.data?.id || bookRes.body.id || bookRes.body.book?.id;
  assert(bookAId, 'Missing book ID');

  // Clean auto-generated copies so our exact 3 test copies control availability
  await queryDB('DELETE FROM book_copies WHERE book_id = $1', [bookAId]);

  // Create 3 physical copies
  const ts = Date.now().toString().slice(-6);
  barcodeA1 = `BC-DMG-${ts}-1`;
  barcodeA2 = `BC-LST-${ts}-2`;
  barcodeA3 = `BC-HLD-${ts}-3`;
  rfidA1 = `RFID-DMG-${ts}-1`;
  rfidA2 = `RFID-LST-${ts}-2`;
  rfidA3 = `RFID-HLD-${ts}-3`;

  const copy1 = await queryDB(
    `INSERT INTO book_copies (tenant_id, book_id, branch_id, barcode, rfid_tag_id, copy_number, status)
     VALUES ($1, $2, $3, $4, $5, 1, 'available') RETURNING id`,
    [tenantId, bookAId, branchId, barcodeA1, rfidA1]
  );
  copyA1Id = copy1.rows[0].id;

  const copy2 = await queryDB(
    `INSERT INTO book_copies (tenant_id, book_id, branch_id, barcode, rfid_tag_id, copy_number, status)
     VALUES ($1, $2, $3, $4, $5, 2, 'available') RETURNING id`,
    [tenantId, bookAId, branchId, barcodeA2, rfidA2]
  );
  copyA2Id = copy2.rows[0].id;

  const copy3 = await queryDB(
    `INSERT INTO book_copies (tenant_id, book_id, branch_id, barcode, rfid_tag_id, copy_number, status)
     VALUES ($1, $2, $3, $4, $5, 3, 'available') RETURNING id`,
    [tenantId, bookAId, branchId, barcodeA3, rfidA3]
  );
  copyA3Id = copy3.rows[0].id;
});

suite.test('Return Book Flow: Damaged Book with fine, reason, remarks & copy status lock', async () => {
  // 1. Issue Copy 1 to Member A
  const issueRes = await apiRequest('/api/circulation/issue', {
    method: 'POST',
    headers: librarian.headers,
    body: {
      barcode: barcodeA1,
      memberId: memberA.id,
      borrowDays: 14
    }
  });
  assertStatus(issueRes, 201, `Issue copy 1 failed: ${JSON.stringify(issueRes.body)}`);
  loanDamagedId = issueRes.body.id || issueRes.body.circulationId;

  // 2. Return as Damaged
  const returnRes = await apiRequest(`/api/circulation/${loanDamagedId}/return`, {
    method: 'POST',
    headers: librarian.headers,
    body: {
      returnStatus: 'damaged',
      damageFine: 175.50,
      damageReason: 'Torn spine and liquid staining on chapters 3-5',
      remarks: 'Returned in wet conditions'
    }
  });
  assertStatus(returnRes, 200, `Return damaged book failed: ${JSON.stringify(returnRes.body)}`);

  // 3. Verify Circulation Record in DB
  const loanDb = await queryDB('SELECT * FROM circulation_records WHERE id = $1', [loanDamagedId]);
  assertEqual(loanDb.rows[0].status, 'returned');
  assertEqual(loanDb.rows[0].fine_type, 'damaged');
  assertEqual(parseFloat(loanDb.rows[0].fine_amount), 175.50);
  assertEqual(loanDb.rows[0].fine_status, 'pending');
  assertEqual(loanDb.rows[0].damage_reason, 'Torn spine and liquid staining on chapters 3-5');
  assertEqual(loanDb.rows[0].remarks, 'Returned in wet conditions');

  // 4. Verify Book Copy Status is 'damaged'
  const copyDb = await queryDB('SELECT status FROM book_copies WHERE id = $1', [copyA1Id]);
  assertEqual(copyDb.rows[0].status, 'damaged');

  // 5. Verify attempting to issue this damaged copy is blocked
  const reIssueRes = await apiRequest('/api/circulation/issue', {
    method: 'POST',
    headers: librarian.headers,
    body: {
      barcode: barcodeA1,
      memberId: memberB.id,
      borrowDays: 14
    }
  });
  assert(reIssueRes.status === 400 || reIssueRes.status === 409, `Damaged copy issue should fail, got ${reIssueRes.status}`);

  // 6. Verify circulation event logged
  const eventDb = await queryDB(
    "SELECT * FROM circulation_events WHERE circulation_id = $1 AND event_type = 'damaged'",
    [loanDamagedId]
  );
  assertEqual(eventDb.rows.length, 1);
});

suite.test('Lost Book Flow: Mark loan as lost, assign replacement charge & status lock', async () => {
  // 1. Issue Copy 2 to Member A
  const issueRes = await apiRequest('/api/circulation/issue', {
    method: 'POST',
    headers: librarian.headers,
    body: {
      barcode: barcodeA2,
      memberId: memberA.id,
      borrowDays: 14
    }
  });
  assertStatus(issueRes, 201, 'Issue copy 2 failed');
  loanLostId = issueRes.body.id || issueRes.body.circulationId;

  // 2. Mark as Lost
  const lostRes = await apiRequest(`/api/circulation/${loanLostId}/lost`, {
    method: 'POST',
    headers: librarian.headers,
    body: {
      replacementCharge: 520.00,
      remarks: 'Member reported lost during transit'
    }
  });
  assertStatus(lostRes, 200, `Mark lost failed: ${JSON.stringify(lostRes.body)}`);

  // 3. Verify DB state
  const loanDb = await queryDB('SELECT * FROM circulation_records WHERE id = $1', [loanLostId]);
  assertEqual(loanDb.rows[0].status, 'lost');
  assertEqual(loanDb.rows[0].fine_type, 'lost');
  assertEqual(parseFloat(loanDb.rows[0].fine_amount), 520.00);
  assertEqual(loanDb.rows[0].fine_status, 'pending');
  assert(loanDb.rows[0].lost_at !== null, 'lost_at should be set');

  // 4. Verify Book Copy is marked 'lost'
  const copyDb = await queryDB('SELECT status FROM book_copies WHERE id = $1', [copyA2Id]);
  assertEqual(copyDb.rows[0].status, 'lost');

  // 5. Idempotent test: calling mark as lost again should return error
  const duplicateLost = await apiRequest(`/api/circulation/${loanLostId}/lost`, {
    method: 'POST',
    headers: librarian.headers,
    body: { replacementCharge: 520.00 }
  });
  assert([400, 409].includes(duplicateLost.status), `Duplicate mark as lost should fail with 400/409, got ${duplicateLost.status}`);

  // 6. Attempting to issue lost copy should fail
  const reIssueRes = await apiRequest('/api/circulation/issue', {
    method: 'POST',
    headers: librarian.headers,
    body: {
      barcode: barcodeA2,
      memberId: memberB.id,
      borrowDays: 7
    }
  });
  assert(reIssueRes.status === 400 || reIssueRes.status === 409, 'Lost copy issuance should fail');
});

suite.test('Fine Waiver Flow: Librarian waives fine with audit reason', async () => {
  // Waive the full lost book charge for Member A
  const waiveRes = await apiRequest(`/api/circulation/${loanLostId}/waive-fine`, {
    method: 'POST',
    headers: librarian.headers,
    body: {
      waiveAmount: 520.00,
      reason: 'Special institutional waiver authorized by Department Chair'
    }
  });
  assertStatus(waiveRes, 200, `Waive fine failed: ${JSON.stringify(waiveRes.body)}`);

  // Verify DB state
  const loanDb = await queryDB('SELECT * FROM circulation_records WHERE id = $1', [loanLostId]);
  assertEqual(parseFloat(loanDb.rows[0].waived_amount), 520.00);
  assertEqual(loanDb.rows[0].fine_status, 'waived');

  // Verify circulation event
  const eventDb = await queryDB(
    "SELECT * FROM circulation_events WHERE circulation_id = $1 AND event_type = 'fine_waive'",
    [loanLostId]
  );
  assertEqual(eventDb.rows.length, 1);
});

suite.test('Fine Payment Flow: Partial & Full payment on damaged fine', async () => {
  // 1. Partial payment of ₹75.50 on damaged fine of ₹175.50
  const payPartialRes = await apiRequest(`/api/circulation/${loanDamagedId}/pay-fine`, {
    method: 'POST',
    headers: librarian.headers,
    body: {
      amount: 75.50
    }
  });
  assertStatus(payPartialRes, 200, `Partial pay failed: ${JSON.stringify(payPartialRes.body)}`);

  const loanDbPartial = await queryDB('SELECT * FROM circulation_records WHERE id = $1', [loanDamagedId]);
  assertEqual(parseFloat(loanDbPartial.rows[0].fine_paid), 75.50);
  assertEqual(loanDbPartial.rows[0].fine_status, 'partially_paid');

  // 2. Full balance settlement of remaining ₹100.00
  const payRemainingRes = await apiRequest(`/api/circulation/${loanDamagedId}/pay-fine`, {
    method: 'POST',
    headers: librarian.headers,
    body: {
      amount: 100.00
    }
  });
  assertStatus(payRemainingRes, 200, `Remaining pay failed: ${JSON.stringify(payRemainingRes.body)}`);

  const loanDbFull = await queryDB('SELECT * FROM circulation_records WHERE id = $1', [loanDamagedId]);
  assertEqual(parseFloat(loanDbFull.rows[0].fine_paid), 175.50);
  assertEqual(loanDbFull.rows[0].fine_status, 'paid');
});

suite.test('Reservation Holds & Automated Allocation Workflow', async () => {
  // 1. Issue Copy 3 so that 0 copies are currently available
  const issueRes = await apiRequest('/api/circulation/issue', {
    method: 'POST',
    headers: librarian.headers,
    body: {
      barcode: barcodeA3,
      memberId: memberA.id,
      borrowDays: 7
    }
  });
  assertStatus(issueRes, 201, `Issue copy 3 failed: ${JSON.stringify(issueRes.body)}`);
  loanHoldId = issueRes.body.id || issueRes.body.circulationId;

  // 2. Member B places a hold reservation on Book A
  const holdRes = await apiRequest('/api/reservations', {
    method: 'POST',
    headers: librarian.headers,
    body: {
      bookId: bookAId,
      memberId: memberB.id,
      pickupBranchId: branchId,
      notes: 'Urgent for final semester project'
    }
  });
  assertStatus(holdRes, 201, `Create reservation failed: ${JSON.stringify(holdRes.body)}`);
  const reservationId = holdRes.body.id || holdRes.body.data?.id;
  assert(reservationId, 'Missing reservation ID');

  // 3. Duplicate Prevention: Attempting to reserve Book A again for Member B must return 409/400
  const dupHoldRes = await apiRequest('/api/reservations', {
    method: 'POST',
    headers: librarian.headers,
    body: {
      bookId: bookAId,
      memberId: memberB.id,
      pickupBranchId: branchId
    }
  });
  assert([400, 409].includes(dupHoldRes.status), `Duplicate reservation should be rejected with 400/409, got ${dupHoldRes.status}`);

  // 4. Return Copy 3 with status 'good' -> Should automatically allocate to Member B's hold!
  const returnRes = await apiRequest(`/api/circulation/${loanHoldId}/return`, {
    method: 'POST',
    headers: librarian.headers,
    body: {
      returnStatus: 'good'
    }
  });
  assertStatus(returnRes, 200, `Return copy 3 failed: ${JSON.stringify(returnRes.body)}`);

  // 5. Verify Reservation status is now 'ready' and copy_id is assigned
  const resDb = await queryDB('SELECT * FROM reservations WHERE id = $1', [reservationId]);
  assertEqual(resDb.rows[0].status, 'ready');
  assertEqual(resDb.rows[0].copy_id, copyA3Id);

  // 6. Verify Book Copy status is now 'reserved' (locked for hold pickup)
  const copyDb = await queryDB('SELECT status FROM book_copies WHERE id = $1', [copyA3Id]);
  assertEqual(copyDb.rows[0].status, 'reserved');

  // 7. Verify Notification was generated for Member B
  const notifDb = await queryDB(
    "SELECT * FROM notifications WHERE recipient_id = $1 AND title ILIKE '%Ready for Pickup%'",
    [memberB.id]
  );
  assert(notifDb.rows.length >= 1, 'Member pickup notification not generated');

  // 8. Fulfilling the reservation (Issuing the reserved copy to Member B)
  const fulfillRes = await apiRequest(`/api/reservations/${reservationId}/fulfill`, {
    method: 'POST',
    headers: librarian.headers
  });
  assertStatus(fulfillRes, 200, `Fulfill hold failed: ${JSON.stringify(fulfillRes.body)}`);

  const resDbAfter = await queryDB('SELECT status FROM reservations WHERE id = $1', [reservationId]);
  assertEqual(resDbAfter.rows[0].status, 'fulfilled');
});

suite.test('Member Portal Fines & Dashboard API Verification', async () => {
  // Query fines for Member A using database directly or member auth
  const finesQuery = await queryDB(
    `SELECT cr.id AS "circulationId", b.title, cr.fine_amount AS "fineAmount", 
            cr.fine_paid AS "finePaid", cr.fine_type AS "fineType", cr.fine_status AS "fineStatus",
            cr.waived_amount AS "waivedAmount", cr.damage_reason AS "damageReason", cr.remarks
     FROM circulation_records cr
     JOIN book_copies bc ON cr.copy_id = bc.id
     JOIN books b ON bc.book_id = b.id
     WHERE cr.member_id = $1`,
    [memberA.id]
  );

  assert(finesQuery.rows.length >= 2, 'Should have at least damaged and lost loan records for Member A');
  
  const damagedRecord = finesQuery.rows.find(r => r.circulationId === loanDamagedId);
  assert(damagedRecord, 'Damaged record missing in member fines query');
  assertEqual(damagedRecord.fineStatus, 'paid');
  assertEqual(damagedRecord.damageReason, 'Torn spine and liquid staining on chapters 3-5');

  const lostRecord = finesQuery.rows.find(r => r.circulationId === loanLostId);
  assert(lostRecord, 'Lost record missing in member fines query');
  assertEqual(lostRecord.fineStatus, 'waived');
  assertEqual(parseFloat(lostRecord.waivedAmount), 520.00);
});

// Run the suite when executed directly
if (require.main === module) {
  suite.run().then(success => {
    process.exit(success ? 0 : 1);
  });
}

module.exports = suite;
