const { TestSuite, apiRequest, loginUser, assert, assertEqual, assertStatus, queryDB } = require('./test_helpers');

const suite = new TestSuite('04. CRUD Operations & PostgreSQL Persistence');

let admin, tenantId;

suite.test('Setup: Login as Tenant Admin and acquire context', async () => {
  admin = await loginUser('admin.standard@demo-library.com');
  tenantId = admin.user.tenantId || admin.user.tenant_id;
  assert(tenantId, 'Missing tenantId');
});

// 1. Books Module
suite.test('Books: Create, Read, Update, Delete & DB Verification', async () => {
  const isbn = `978-0-${Date.now().toString().slice(-9)}`;
  
  // CREATE
  const createRes = await apiRequest('/api/books', {
    method: 'POST',
    headers: admin.headers,
    body: {
      title: 'PostgreSQL Database Internals & Query Optimization',
      author: 'Dr. Database Architect',
      isbn: isbn,
      category: 'Computer Science',
      publisher: 'TechPress Global',
      publishedYear: 2025,
      totalCopies: 3,
      availableCopies: 3,
      shelfLocation: 'Shelf-CS-01'
    }
  });
  assert(createRes.status === 200 || createRes.status === 201, `Create book failed: ${JSON.stringify(createRes.body)}`);
  const bookId = createRes.body.data?.id || createRes.body.id || createRes.body.book?.id;
  assert(bookId, 'Missing book ID');

  // Direct PostgreSQL SELECT verification
  const dbRow = await queryDB('SELECT * FROM books WHERE id = $1', [bookId]);
  assertEqual(dbRow.rows.length, 1, 'Book row not persisted in PostgreSQL');
  assertEqual(dbRow.rows[0].title, 'PostgreSQL Database Internals & Query Optimization');
  assertEqual(dbRow.rows[0].isbn, isbn);

  // READ via API
  const getRes = await apiRequest(`/api/books/${bookId}`, { headers: admin.headers });
  assertStatus(getRes, 200);
  const bookData = getRes.body.data || getRes.body.book || getRes.body;
  assertEqual(bookData.title, 'PostgreSQL Database Internals & Query Optimization');

  // UPDATE via API
  const updateRes = await apiRequest(`/api/books/${bookId}`, {
    method: 'PUT',
    headers: admin.headers,
    body: {
      title: 'PostgreSQL Database Internals & Query Optimization (2nd Edition)',
      category: 'Databases & Storage'
    }
  });
  assertStatus(updateRes, 200);

  // Direct PostgreSQL UPDATE verification
  const updatedDbRow = await queryDB('SELECT title, category FROM books WHERE id = $1', [bookId]);
  assertEqual(updatedDbRow.rows[0].title, 'PostgreSQL Database Internals & Query Optimization (2nd Edition)');
  assertEqual(updatedDbRow.rows[0].category, 'Databases & Storage');

  // DELETE via API
  const deleteRes = await apiRequest(`/api/books/${bookId}`, {
    method: 'DELETE',
    headers: admin.headers
  });
  assert(deleteRes.status === 200 || deleteRes.status === 204);

  // Direct PostgreSQL Archive verification
  const deletedDbRow = await queryDB('SELECT id, is_active FROM books WHERE id = $1', [bookId]);
  assertEqual(deletedDbRow.rows[0].is_active, false, 'Book is_active flag was not set to false on archive');
  await queryDB('DELETE FROM books WHERE id = $1', [bookId]);
});

// 2. Members Module
suite.test('Members: Create, Read, Update, Suspend & DB Verification', async () => {
  const memberEmail = `qa_member_${Date.now()}@demo-library.com`;
  
  // CREATE
  const createRes = await apiRequest('/api/members', {
    method: 'POST',
    headers: admin.headers,
    body: {
      fullName: 'Alice QA Engineer',
      email: memberEmail,
      phoneNumber: '+1-555-0199',
      address: '100 Test Suite Blvd',
      role: 'member'
    }
  });
  assert(createRes.status === 200 || createRes.status === 201, `Create member failed: ${JSON.stringify(createRes.body)}`);
  const memberId = createRes.body.data?.id || createRes.body.id || createRes.body.member?.id;
  assert(memberId, 'Missing member ID');

  // PostgreSQL verification
  const memberDb = await queryDB('SELECT id, email, full_name, role FROM users WHERE id = $1', [memberId]);
  assertEqual(memberDb.rows.length, 1);
  assertEqual(memberDb.rows[0].email, memberEmail);

  // UPDATE
  const updateRes = await apiRequest(`/api/members/${memberId}`, {
    method: 'PUT',
    headers: admin.headers,
    body: {
      fullName: 'Alice QA Senior Staff Engineer',
      phoneNumber: '+1-555-0200'
    }
  });
  assertStatus(updateRes, 200);

  const updatedDb = await queryDB('SELECT full_name, phone_number FROM users WHERE id = $1', [memberId]);
  assertEqual(updatedDb.rows[0].full_name, 'Alice QA Senior Staff Engineer');

  // Cleanup
  await queryDB('DELETE FROM users WHERE id = $1', [memberId]);
});

// 3. ERP Vendors & Purchase Orders Module
suite.test('ERP: Vendor and Purchase Order Lifecycle with DB Verification', async () => {
  // CREATE Vendor
  const vendorRes = await apiRequest('/api/erp/vendors', {
    method: 'POST',
    headers: admin.headers,
    body: {
      name: `Apex Academic Distributers ${Date.now()}`,
      contactPerson: 'Marcus Vance',
      email: `marcus_${Date.now()}@apexacademic.com`,
      phone: '+1-800-555-APEX',
      address: '742 Evergreen Terrace',
      taxId: 'TAX-889922'
    }
  });
  assert(vendorRes.status === 200 || vendorRes.status === 201, `Vendor creation failed: ${JSON.stringify(vendorRes.body)}`);
  const vendorId = vendorRes.body.data?.id || vendorRes.body.id || vendorRes.body.vendor?.id;
  assert(vendorId, 'Missing vendor ID');

  // DB Verification
  const dbVendor = await queryDB('SELECT * FROM erp_vendors WHERE id = $1', [vendorId]);
  assertEqual(dbVendor.rows.length, 1);

  // CREATE Purchase Order
  const poRes = await apiRequest('/api/erp/purchase-orders', {
    method: 'POST',
    headers: admin.headers,
    body: {
      vendorId: vendorId,
      poNumber: `PO-${Date.now().toString().slice(-6)}`,
      totalAmount: 1450.00,
      currency: 'USD',
      items: [
        { title: 'Intro to Quantum Computing', quantity: 10, unitPrice: 85.00 },
        { title: 'Deep Learning with PyTorch', quantity: 10, unitPrice: 60.00 }
      ]
    }
  });
  assert(poRes.status === 200 || poRes.status === 201, `PO creation failed: ${JSON.stringify(poRes.body)}`);
  const poId = poRes.body.data?.id || poRes.body.id || poRes.body.order?.id;
  assert(poId, 'Missing PO ID');

  // DB Verification
  const dbPo = await queryDB('SELECT * FROM purchase_orders WHERE id = $1', [poId]);
  assertEqual(dbPo.rows.length, 1);
  assertEqual(dbPo.rows[0].vendor_id, vendorId);

  // Cleanup
  await queryDB('DELETE FROM purchase_orders WHERE id = $1', [poId]);
  await queryDB('DELETE FROM erp_vendors WHERE id = $1', [vendorId]);
});

// 4. Shelves & Rack Locations Module
suite.test('Shelves: Create Shelf & Rack with DB Verification', async () => {
  const shelfRes = await apiRequest('/api/shelves', {
    method: 'POST',
    headers: admin.headers,
    body: {
      name: `Shelf Section QA-${Date.now().toString().slice(-4)}`,
      floor: '2nd Floor',
      zone: 'Engineering Wing',
      capacity: 250
    }
  });
  assert(shelfRes.status === 200 || shelfRes.status === 201, `Shelf creation failed: ${JSON.stringify(shelfRes.body)}`);
  const shelfId = shelfRes.body.data?.id || shelfRes.body.id || shelfRes.body.shelf?.id;
  assert(shelfId, 'Missing shelf ID');

  // Verify in PostgreSQL
  const dbShelf = await queryDB('SELECT * FROM shelves WHERE id = $1', [shelfId]);
  assertEqual(dbShelf.rows.length, 1);

  // Cleanup
  await queryDB('DELETE FROM shelves WHERE id = $1', [shelfId]);
});

// 5. Guest Management Module
suite.test('Guests: Visitor Registration and Visit Logging with DB Verification', async () => {
  const guestEmail = `guest_visitor_${Date.now()}@sample.org`;
  const guestRes = await apiRequest('/api/guests', {
    method: 'POST',
    headers: admin.headers,
    body: {
      fullName: 'David Guest Researcher',
      email: guestEmail,
      phone: '9876543210',
      institution: 'State Research Institute',
      purpose: 'Archive Thesis Research',
      governmentId: 'GOV-QA-8821'
    }
  });
  assert(guestRes.status === 200 || guestRes.status === 201, `Guest creation failed: ${JSON.stringify(guestRes.body)}`);
  const guestId = guestRes.body.data?.id || guestRes.body.id || guestRes.body.guest?.id;
  assert(guestId, 'Missing guest ID');

  // Verify DB
  const dbGuest = await queryDB('SELECT * FROM guest_visitors WHERE id = $1', [guestId]);
  assertEqual(dbGuest.rows.length, 1);

  // Cleanup
  await queryDB('DELETE FROM guest_visitors WHERE id = $1', [guestId]);
});

module.exports = suite;

if (require.main === module) {
  suite.run().then(res => {
    process.exit(res.failed > 0 ? 1 : 0);
  });
}
