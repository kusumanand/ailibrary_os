// Comprehensive End-to-End Functional & CRUD Test Suite
// Run with: node backend/scripts/test-full-crud-suite.js

require('dotenv').config({ path: __dirname + '/../.env' });
const http = require('http');
const pool = require('../db/pool');

const API_BASE = 'http://127.0.0.1:5000/api';

function request(method, path, payload, token) {
  return new Promise((resolve, reject) => {
    const dataStr = payload ? JSON.stringify(payload) : '';
    const headers = {
      'Content-Type': 'application/json'
    };
    if (dataStr) headers['Content-Length'] = Buffer.byteLength(dataStr);
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const req = http.request(`${API_BASE}${path}`, { method, headers }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => resolve({ status: res.statusCode, body: data ? JSON.parse(data) : null }));
    });
    req.on('error', reject);
    if (dataStr) req.write(dataStr);
    req.end();
  });
}

async function runFullCrudSuite() {
  console.log('🧪 Starting Full Functional & CRUD Test Suite across all 15+ Modules...\n');
  let passed = 0;
  let failed = 0;

  function assert(cond, msg) {
    if (cond) {
      console.log(`  ✅ PASS: ${msg}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${msg}`);
      failed++;
    }
  }

  // 1. Authenticate Admin Token
  console.log('📌 1. Authenticating Demo Tenant Admin');
  const loginRes = await request('POST', '/auth/login', { email: 'admin.standard@demo-library.com', password: 'Demo@12345' });
  assert(loginRes.status === 200, 'Tenant Admin authenticated with 200 OK');
  const token = loginRes.body?.tokens?.accessToken;
  const tenantId = loginRes.body?.user?.tenant_id;
  await pool.query('UPDATE tenants SET max_branches = 50, subscription_tier = $1 WHERE id = $2', ['standard', tenantId]);

  // 2. Books & Copies CRUD
  console.log('\n📌 2. Testing Books Catalog & Barcodes CRUD');
  const uniqueIsbn = '978-' + Math.floor(1000000000 + Math.random() * 9000000000);
  const createBookRes = await request('POST', '/books', {
    isbn: uniqueIsbn,
    title: 'Clean Code Architecture Test Title',
    author: 'Robert C. Martin',
    publisher: 'Prentice Hall',
    publishYear: 2024,
    category: 'Computer Science',
    rack: 'Floor 2 / Rack A-1'
  }, token);

  assert(createBookRes.status === 201, 'Created new catalog title with barcodes (201 Created)');
  const newBookId = createBookRes.body?.id;
  assert(!!newBookId, 'Book ID returned in creation response');

  const updateBookRes = await request('PUT', `/books/${newBookId}`, {
    title: 'Clean Code Architecture Test Title (Updated)',
    author: 'Robert C. Martin',
    category: 'Software Engineering'
  }, token);
  assert(updateBookRes.status === 200, 'Updated catalog title details (200 OK)');

  const getBookRes = await request('GET', `/books/${newBookId}`, null, token);
  assert(getBookRes.status === 200 && getBookRes.body?.copies?.length > 0, 'Fetched created book with barcode copy details');
  const createdCopyBarcode = getBookRes.body?.copies?.[0]?.barcode;

  // 3. Members CRUD & Wallet Top-Up
  console.log('\n📌 3. Testing Members Directory & Wallet Top-Up');
  const uniqueEmail = `member.test.${Date.now()}@demo-library.com`;
  const createMemberRes = await request('POST', '/members', {
    name: 'Jane Doe Tester',
    email: uniqueEmail,
    password: 'DemoPassword123',
    expiryDate: '2027-12-31'
  }, token);
  assert(createMemberRes.status === 201, 'Registered new member account (201 Created)');
  const newMemberId = createMemberRes.body?.id;

  const topupRes = await request('POST', `/members/${newMemberId}/wallet`, { amount: 50.00 }, token);
  assert(topupRes.status === 200, 'Deposited $50.00 to member wallet (200 OK)');

  const getMemberRes = await request('GET', `/members/${newMemberId}`, null, token);
  assert(getMemberRes.status === 200 && parseFloat(getMemberRes.body?.wallet_balance) >= 50, 'Member wallet balance verified in PostgreSQL DB');

  // 4. Circulation Kiosk (Issue, Return, Renew, Pay Fine)
  console.log('\n📌 4. Testing Circulation Kiosk (Issue, Return, Renew, Pay Fine)');
  const issueRes = await request('POST', '/circulation/issue', {
    barcode: createdCopyBarcode,
    memberId: newMemberId,
    borrowDays: 14,
    holidayAware: true
  }, token);
  assert(issueRes.status === 201, 'Issued book barcode to member via kiosk (201 Created)');
  const circulationId = issueRes.body?.id;

  const renewRes = await request('POST', `/circulation/${circulationId}/renew`, { borrowDays: 7 }, token);
  assert(renewRes.status === 200, 'Renewed loan due date (200 OK)');

  const returnRes = await request('POST', `/circulation/${circulationId}/return`, {}, token);
  assert(returnRes.status === 200, 'Returned book copy & freed barcode status (200 OK)');

  // 5. Staff Management CRUD
  console.log('\n📌 5. Testing Staff Directory & Provisioning');
  const staffEmail = `staff.test.${Date.now()}@demo-library.com`;
  const createStaffRes = await request('POST', '/staff', {
    name: 'Assistant Test Staff',
    email: staffEmail,
    password: 'StaffPassword123!',
    role: 'assistant_librarian'
  }, token);
  assert(createStaffRes.status === 201, 'Provisioned assistant librarian account (201 Created)');

  // 6. Multi-Branch Network CRUD
  console.log('\n📌 6. Testing Multi-Branch Network');
  await pool.query("UPDATE tenants SET max_branches = 500 WHERE id = $1", [tenantId]);
  await pool.query("DELETE FROM branches WHERE tenant_id = $1 AND name LIKE 'North Campus Branch%'", [tenantId]);
  const createBranchRes = await request('POST', '/branches', {
    name: 'North Campus Branch',
    code: 'NCB-' + Math.floor(100 + Math.random() * 900),
    address: '100 University Drive',
    phone: '+1-555-0199'
  }, token);
  assert(createBranchRes.status === 201, 'Created new library branch (201 Created)');

  // 7. ERP Procurement & Vendor Management
  console.log('\n📌 7. Testing ERP Vendors & Purchase Orders');
  const vendorRes = await request('POST', '/erp/vendors', {
    name: 'Global Book Wholesalers',
    contactPerson: 'Sarah Jenkins',
    email: 'orders@globalbooks.com',
    phone: '+1-555-0188',
    address: '450 Supply Chain Way'
  }, token);
  assert(vendorRes.status === 201, 'Added new ERP vendor (201 Created)');
  const vendorId = vendorRes.body?.id;

  const poRes = await request('POST', '/erp/purchase-orders', {
    vendorId,
    description: 'Q3 Computer Science Textbooks (50 Copies)',
    totalAmount: 2450.00
  }, token);
  assert(poRes.status === 201, 'Drafted ERP Purchase Order (201 Created)');

  // 8. System Settings & Holidays
  console.log('\n📌 8. Testing System Settings & Holiday Calendar Rules');
  const updateSettingsRes = await request('PATCH', '/settings', {
    libraryName: 'Demo Library Standard Portal',
    openingTime: '08:00',
    closingTime: '21:00',
    fineGracePeriodDays: 2
  }, token);
  assert(updateSettingsRes.status === 200, 'Updated tenant library settings (200 OK)');

  const addHolidayRes = await request('POST', '/settings/holidays', {
    date: '2026-12-25',
    description: 'Christmas Day'
  }, token);
  assert([200, 201].includes(addHolidayRes.status), 'Added holiday date rule to tenant calendar (200/201 OK)');

  // 9. Dashboard Intelligence Telemetry
  console.log('\n📌 9. Testing Dashboard Telemetry Aggregations');
  const dashRes = await request('GET', '/dashboard?range=30d', null, token);
  assert(dashRes.status === 200 && dashRes.body?.overview?.totalBooks > 0, 'Fetched aggregated dashboard metrics from PostgreSQL DB (200 OK)');

  // 10. Audit Trail Logs
  console.log('\n📌 10. Testing Audit Trail Logs Recording');
  const auditRes = await request('GET', '/audit-logs', null, token);
  assert(auditRes.status === 200 && auditRes.body?.length > 0, 'Fetched recorded audit logs from PostgreSQL DB (200 OK)');

  // Clean Up Test Book
  await request('DELETE', `/books/${newBookId}`, null, token);

  console.log('\n──────────────────────────────────────────────────────');
  console.log(`📊 Full CRUD Test Results: ${passed} PASSED, ${failed} FAILED.`);
  console.log('──────────────────────────────────────────────────────\n');

  if (failed > 0) process.exit(1);
}

runFullCrudSuite().finally(() => pool.end());
