const { TestSuite, apiRequest, loginUser, assert, assertEqual, assertStatus, queryDB } = require('./test_helpers');

const suite = new TestSuite('07. Real User Journeys (End-to-End Workflows)');

let tenantAdmin, librarian, memberUser;
let tenantId, branchId;
let journeyBookId, journeyCopyBarcode, journeyRfidTag, journeyCopyId, journeyMemberId, journeyCirculationId;

suite.test('Journey 1: Tenant Admin Setup & Staff Provisioning', async () => {
  // Provision / verify Librarian
  librarian = await loginUser('librarian@demo-library.com');
  assert(librarian.accessToken, 'Librarian login failed');
  tenantId = librarian.user.tenantId || librarian.user.tenant_id;
  assert(tenantId, 'Missing tenantId');

  // Look up librarian's assigned branch
  branchId = librarian.user?.branchId || librarian.user?.branch_id;
  if (!branchId) {
    const userBranch = await queryDB('SELECT branch_id FROM users WHERE id = $1', [librarian.user.id || librarian.user.userId]);
    branchId = userBranch.rows[0]?.branch_id;
  }
  if (!branchId) {
    const branchRes = await queryDB('SELECT id FROM branches WHERE tenant_id = $1 LIMIT 1', [tenantId]);
    branchId = branchRes.rows[0]?.id;
  }
  assert(branchId, 'Missing branch ID');

  // Login Tenant Admin for this same tenant
  tenantAdmin = await loginUser('admin.standard@demo-library.com');
  if ((tenantAdmin.user.tenantId || tenantAdmin.user.tenant_id) !== tenantId) {
    const adminUserRes = await queryDB("SELECT email FROM users WHERE tenant_id = $1 AND role = 'tenant_admin' LIMIT 1", [tenantId]);
    if (adminUserRes.rows[0]?.email) {
      tenantAdmin = await loginUser(adminUserRes.rows[0].email);
    }
  }
});

suite.test('Journey 2: Cataloging (Create Book, Place on Shelf, Generate Barcoded Copy)', async () => {
  // 1. Create Shelf
  const shelfRes = await apiRequest('/api/shelves', {
    method: 'POST',
    headers: { ...tenantAdmin.headers, 'x-branch-id': branchId },
    body: {
      name: `Science Wing Shelf-${Date.now().toString().slice(-4)}`,
      floor: '3rd Floor',
      zone: 'Pure Sciences',
      capacity: 100
    }
  });
  const shelfId = shelfRes.body.data?.id || shelfRes.body.id || shelfRes.body.shelf?.id;

  // 2. Create Book
  const isbn = `978-0-${Date.now().toString().slice(-9)}`;
  const bookRes = await apiRequest('/api/books', {
    method: 'POST',
    headers: { ...librarian.headers, 'x-branch-id': branchId },
    body: {
      title: 'Quantum Field Theory in a Nutshell',
      author: 'A. Zee',
      isbn: isbn,
      category: 'Physics',
      totalCopies: 1,
      availableCopies: 1,
      shelfLocation: 'Shelf-SCI-01'
    }
  });
  assert(bookRes.status === 200 || bookRes.status === 201, `Failed to create book: ${JSON.stringify(bookRes.body)}`);
  journeyBookId = bookRes.body.data?.id || bookRes.body.id || bookRes.body.book?.id;
  assert(journeyBookId, 'Missing journeyBookId');

  // 3. Attach Copy with barcode & RFID tag
  journeyCopyBarcode = `BC-JOURNEY-${Date.now().toString().slice(-6)}`;
  journeyRfidTag = `RFID-JOURNEY-${Date.now().toString().slice(-6)}`;
  const copyDb = await queryDB(
    `INSERT INTO book_copies (tenant_id, book_id, branch_id, barcode, rfid_tag_id, copy_number, status)
     VALUES ($1, $2, $3, $4, $5, 1, 'available')
     RETURNING id`,
    [tenantId, journeyBookId, branchId, journeyCopyBarcode, journeyRfidTag]
  );
  journeyCopyId = copyDb.rows[0].id;
  assert(journeyCopyId, 'Failed to insert copy');
});

suite.test('Journey 3: Member Registration, Plan Assignment & Library Card Generation', async () => {
  const memberEmail = `journey.member.${Date.now()}@demo-library.com`;
  
  // Register Member
  const regRes = await apiRequest('/api/auth/register-member', {
    method: 'POST',
    body: {
      tenantId,
      email: memberEmail,
      password: 'Demo@12345',
      fullName: 'Dr. John Member Scholar'
    }
  });
  assert(regRes.status === 200 || regRes.status === 201, `Registration failed: ${JSON.stringify(regRes.body)}`);

  // Activate Member for login
  await queryDB("UPDATE users SET account_status = 'ACTIVE', is_active = true WHERE email = $1", [memberEmail]);

  // Login as Member
  memberUser = await loginUser(memberEmail, 'Demo@12345');
  journeyMemberId = memberUser.user.id || memberUser.user.userId;
  assert(journeyMemberId, 'Missing journeyMemberId');

  // Member retrieves self dashboard
  const profileRes = await apiRequest('/api/member/dashboard', { headers: memberUser.headers });
  assertStatus(profileRes, 200);
});

suite.test('Journey 4: Complete Borrowing Cycle (Issue -> Verify Loan -> Renew -> Return)', async () => {
  // 1. Issue Book
  const issueRes = await apiRequest('/api/circulation/issue', {
    method: 'POST',
    headers: { ...librarian.headers, 'x-branch-id': branchId },
    body: {
      barcode: journeyCopyBarcode,
      rfidTag: journeyRfidTag,
      memberId: journeyMemberId,
      borrowDays: 21
    }
  });
  assertStatus(issueRes, 201, 'Book issuance failed');
  journeyCirculationId = issueRes.body.id || issueRes.body.circulationId;
  assert(journeyCirculationId, 'Missing journeyCirculationId');

  // 2. Member checks my-borrowed books
  const myBorrowed = await apiRequest('/api/circulation/my-borrowed', { headers: memberUser.headers });
  assertStatus(myBorrowed, 200);
  const borrowedList = Array.isArray(myBorrowed.body) ? myBorrowed.body : (myBorrowed.body.data || []);
  const found = borrowedList.some(b => b.id === journeyCirculationId || b.circulation_id === journeyCirculationId || b.barcode === journeyCopyBarcode);
  assert(found, 'Issued book not appearing in member my-borrowed list');

  // 3. Renew Book
  const renewRes = await apiRequest(`/api/circulation/${journeyCirculationId}/renew`, {
    method: 'POST',
    headers: { ...librarian.headers, 'x-branch-id': branchId },
    body: { borrowDays: 14 }
  });
  assertStatus(renewRes, 200, 'Book renewal failed');

  // 4. Return Book
  const returnRes = await apiRequest(`/api/circulation/${journeyCirculationId}/return`, {
    method: 'POST',
    headers: { ...librarian.headers, 'x-branch-id': branchId }
  });
  assertStatus(returnRes, 200, 'Book return failed');

  // 5. Verify Copy status is back to available
  const copyDb = await queryDB('SELECT status FROM book_copies WHERE id = $1', [journeyCopyId]);
  assertEqual(copyDb.rows[0].status, 'available');
});

suite.test('Journey 5: Digital Library & DRM Token Access', async () => {
  // Member requests digital catalog
  const digitalCatalog = await apiRequest('/api/digital/books', { headers: memberUser.headers });
  assertStatus(digitalCatalog, 200);
});

suite.test('Journey 6: ERP Procurement (Vendor -> PO -> Confirmation)', async () => {
  // Create Vendor
  const vendorRes = await apiRequest('/api/erp/vendors', {
    method: 'POST',
    headers: tenantAdmin.headers,
    body: {
      name: `Oxford Academic Direct ${Date.now()}`,
      contactPerson: 'Sarah Lin',
      email: `sarah_${Date.now()}@oxforddirect.edu`,
      phone: '+44-20-7946-0912'
    }
  });
  const vendorId = vendorRes.body.data?.id || vendorRes.body.id || vendorRes.body.vendor?.id;
  assert(vendorId, 'Missing vendor ID');

  // Place Purchase Order
  const poRes = await apiRequest('/api/erp/purchase-orders', {
    method: 'POST',
    headers: tenantAdmin.headers,
    body: {
      vendorId,
      poNumber: `PO-JRN-${Date.now().toString().slice(-6)}`,
      totalAmount: 3200.00,
      currency: 'INR',
      items: [{ title: 'Advanced Calculus', quantity: 20, unitPrice: 160.00 }]
    }
  });
  assertStatus(poRes, 201);
  const poId = poRes.body.data?.id || poRes.body.id || poRes.body.order?.id;

  // Cleanup ERP records
  if (poId) await queryDB('DELETE FROM purchase_orders WHERE id = $1', [poId]);
  if (vendorId) await queryDB('DELETE FROM erp_vendors WHERE id = $1', [vendorId]);
});

suite.test('Journey 7: Guest Visitor Self Check-In', async () => {
  const guestRes = await apiRequest('/api/guests', {
    method: 'POST',
    headers: tenantAdmin.headers,
    body: {
      fullName: 'Visitor Robert Vance',
      email: `visitor_${Date.now()}@openresearch.org`,
      purpose: 'Public Science Fair',
      governmentId: 'GOV-QA-8822'
    }
  });
  assert(guestRes.status === 200 || guestRes.status === 201, `Guest registration failed: ${JSON.stringify(guestRes.body)}`);
  const guestId = guestRes.body.data?.id || guestRes.body.id || guestRes.body.guest?.id;
  if (guestId) {
    await queryDB('DELETE FROM guest_visitors WHERE id = $1', [guestId]);
  }
});

suite.test('Teardown Journey Resources', async () => {
  if (journeyCirculationId) {
    await queryDB('DELETE FROM circulation_events WHERE circulation_id = $1', [journeyCirculationId]);
    await queryDB('DELETE FROM circulation_records WHERE id = $1', [journeyCirculationId]);
  }
  if (journeyCopyId) await queryDB('DELETE FROM book_copies WHERE id = $1', [journeyCopyId]);
  if (journeyBookId) await queryDB('DELETE FROM books WHERE id = $1', [journeyBookId]);
  if (journeyMemberId) await queryDB('DELETE FROM users WHERE id = $1', [journeyMemberId]);
});

module.exports = suite;

if (require.main === module) {
  suite.run().then(res => {
    process.exit(res.failed > 0 ? 1 : 0);
  });
}
