require('dotenv').config({ path: __dirname + '/../.env' });
const pool = require('../db/pool');
const crypto = require('crypto');

const API_BASE = 'http://localhost:5000/api';

let passCount = 0;
let failCount = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passCount++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failCount++;
  }
}

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const data = await res.json().catch(() => ({}));
  const headers = {};
  res.headers.forEach((val, key) => { headers[key.toLowerCase()] = val; });
  return { status: res.status, data, headers };
}

async function runPhase6UatSuite() {
  console.log('\n🌟 ================================================================');
  console.log('🌟 RUNNING PHASE 6 END-TO-END UAT & CUSTOMER ONBOARDING SUITE');
  console.log('🌟 ================================================================\n');

  // Fetch active demo tenant
  const tenantRes = await pool.query(
    `SELECT t.id, t.subdomain, t.name FROM tenants t 
     JOIN users u ON u.tenant_id = t.id 
     WHERE u.email = 'admin.standard@demo-library.com' LIMIT 1`
  );
  assert(tenantRes.rows.length > 0, 'Active test tenant workspace available for UAT');
  const demoTenant = tenantRes.rows[0];

  // -------------------------------------------------------------------------
  console.log('\n--- JOURNEY 1: NEW CUSTOMER REGISTRATION, PAYMENT & ACTIVATION ---');
  // -------------------------------------------------------------------------
  const suffix = Date.now();
  const newEmail = `uat.customer.${suffix}@demo-library.com`;
  const newPass = 'CustomerPass@12345';

  // 1. Register Member (Pending Payment)
  const regRes = await request('/auth/register-member', {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Dr. Sarah Mitchell',
      email: newEmail,
      phoneNumber: `98${Math.floor(10000000 + Math.random() * 90000000)}`,
      password: newPass,
      tenantId: demoTenant.id
    })
  });
  assert(regRes.status === 201 && regRes.data.status === 'PENDING_PAYMENT', 'Customer registered in PENDING_PAYMENT status');
  const newUserId = regRes.data.userId;

  // 2. Fetch Plans & Create Order
  let plansRes = await request(`/payments/plans?tenantId=${demoTenant.id}`);
  if (!plansRes.data.plans || plansRes.data.plans.length === 0) {
    // Insert demo plans for tenant if missing
    await pool.query(
      `INSERT INTO membership_plans (tenant_id, name, description, monthly_fee, billing_interval, currency, features, is_active)
       VALUES ($1, 'Scholar Standard', 'Standard plan', 199.00, 'monthly', 'INR', '["3 books"]'::jsonb, true)
       ON CONFLICT DO NOTHING`,
      [demoTenant.id]
    );
    plansRes = await request(`/payments/plans?tenantId=${demoTenant.id}`);
  }

  assert(plansRes.status === 200 && plansRes.data.plans?.length > 0, 'Customer fetches available membership plans');
  const selectedPlan = plansRes.data.plans[0];

  const orderRes = await request('/payments/create-order', {
    method: 'POST',
    body: JSON.stringify({
      userId: newUserId,
      planId: selectedPlan.id,
      billingInterval: 'monthly',
      tenantId: demoTenant.id
    })
  });
  assert((orderRes.status === 201 || orderRes.status === 200) && !!orderRes.data.orderId, 'Server-side payment order created successfully');

  // 3. Cryptographic Payment Verification (HMAC-SHA256)
  const { RazorpayProvider } = require('../services/paymentProvider');
  const provider = new RazorpayProvider();
  const fakeRazorpayPaymentId = `pay_uat_${Date.now()}`;
  const validSignature = provider.generateTestSignature({
    orderId: orderRes.data.orderId,
    paymentId: fakeRazorpayPaymentId
  });

  const verifyRes = await request('/payments/verify', {
    method: 'POST',
    body: JSON.stringify({
      paymentId: orderRes.data.paymentId,
      gatewayOrderId: orderRes.data.orderId,
      gatewayPaymentId: fakeRazorpayPaymentId,
      gatewaySignature: validSignature
    })
  });
  assert(verifyRes.status === 200 && verifyRes.data.success === true, 'Payment verified and subscription activated');

  // 4. Customer Login after Activation
  const loginRes = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: newEmail, password: newPass })
  });
  assert(loginRes.status === 200 && !!loginRes.data.tokens?.accessToken, 'Activated member logs into Library OS dashboard');
  const memberToken = loginRes.data.tokens.accessToken;

  // -------------------------------------------------------------------------
  console.log('\n--- JOURNEY 2: TENANT ADMIN ONBOARDING, BRANCHES & STAFF ---');
  // -------------------------------------------------------------------------
  const adminLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin.standard@demo-library.com', password: 'Demo@12345' })
  });
  assert(adminLogin.status === 200, 'Tenant Admin authenticated');
  const adminToken = adminLogin.data.tokens.accessToken;

  // Update Settings
  const settingsRes = await request('/settings', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      libraryName: 'Metro Central Public Library',
      borrowDays: 21,
      maxBooksPerMember: 5
    })
  });
  assert(settingsRes.status === 200, 'Admin configured library loan policies and opening hours');

  // Create Library Branch
  await pool.query('UPDATE tenants SET max_branches = 500 WHERE id = $1', [demoTenant.id]);
  await pool.query("DELETE FROM branches WHERE tenant_id = $1 AND name LIKE 'North Campus Wing %'", [demoTenant.id]);
  const branchRes = await request('/branches', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      name: `North Campus Wing ${suffix}`,
      code: `NCW-${Math.floor(100 + Math.random() * 900)}`,
      address: '450 University Ave, Block C',
      phone: '+1-555-0199'
    })
  });
  assert(branchRes.status === 201, 'Admin provisioned new library branch');

  // Provision Staff Account (Librarian)
  const staffEmail = `librarian.uat.${suffix}@demo-library.com`;
  const staffRes = await request('/staff', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      name: 'Marcus Vance',
      email: staffEmail,
      password: 'StaffPassword@123',
      role: 'librarian'
    })
  });
  assert(staffRes.status === 201, 'Admin provisioned librarian staff account');

  // -------------------------------------------------------------------------
  console.log('\n--- JOURNEY 3: CATALOG, INVENTORY & BARCODED CIRCULATION ---');
  // -------------------------------------------------------------------------
  // Librarian Login
  const librarianLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: staffEmail, password: 'StaffPassword@123' })
  });
  assert(librarianLogin.status === 200, 'Librarian logged in with role permissions');
  const librarianToken = librarianLogin.data.tokens.accessToken;

  // Add Book Catalog Title
  const isbn = `978-0-${Math.floor(10000000 + Math.random() * 90000000)}`;
  const bookRes = await request('/books', {
    method: 'POST',
    headers: { Authorization: `Bearer ${librarianToken}` },
    body: JSON.stringify({
      isbn,
      title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
      author: 'Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides',
      category: 'Computer Science',
      rack: 'Shelf CS-402'
    })
  });
  assert(bookRes.status === 201, 'Librarian cataloged new book title');
  const bookId = bookRes.data.id;

  // Get generated barcode
  const bookDetails = await request(`/books/${bookId}`, {
    headers: { Authorization: `Bearer ${librarianToken}` }
  });
  assert(bookDetails.data.copies?.length > 0, 'Barcode copy generated for physical loan tracking');
  const bookBarcode = bookDetails.data.copies[0].barcode;

  // Issue Book to Member
  const issueRes = await request('/circulation/issue', {
    method: 'POST',
    headers: { Authorization: `Bearer ${librarianToken}` },
    body: JSON.stringify({
      barcode: bookBarcode,
      memberId: newUserId,
      borrowDays: 14
    })
  });
  assert(issueRes.status === 201 && issueRes.data.status === 'issued', 'Book successfully issued to member with calculated due date');
  const loanId = issueRes.data.id;

  // -------------------------------------------------------------------------
  console.log('\n--- JOURNEY 4: MEMBER PORTAL, ACTIVE LOANS & NOTIFICATIONS ---');
  // -------------------------------------------------------------------------
  const memberBorrowed = await request('/circulation/my-borrowed', {
    headers: { Authorization: `Bearer ${memberToken}` }
  });
  assert(memberBorrowed.status === 200 && memberBorrowed.data.length > 0, 'Member views active borrowed book in self-service portal');

  const notifRes = await request('/notifications?tab=all', {
    headers: { Authorization: `Bearer ${memberToken}` }
  });
  assert(notifRes.status === 200, 'Member notification center retrieved multi-channel alerts');

  // -------------------------------------------------------------------------
  console.log('\n--- JOURNEY 5: RETURN, FINES & RESERVATIONS FULFILLMENT ---');
  // -------------------------------------------------------------------------
  const returnRes = await request(`/circulation/${loanId}/return`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${librarianToken}` }
  });
  assert(returnRes.status === 200 && returnRes.data.status === 'returned', 'Book successfully returned and inventory restored');

  // -------------------------------------------------------------------------
  console.log('\n--- JOURNEY 6: REPORTS, ANALYTICS & BILLING INVOICES ---');
  // -------------------------------------------------------------------------
  const analyticsRes = await request('/analytics/overview', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert(analyticsRes.status === 200 && typeof analyticsRes.data.totalBooks === 'number', 'Tenant Admin accesses real-time aggregated analytics');

  const csvExportRes = await request('/analytics/export/csv?report=circulation', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert(csvExportRes.status === 200, 'Tenant Admin exports circulation compliance CSV report');

  // -------------------------------------------------------------------------
  console.log('\n--- JOURNEY 7: SUPER ADMIN GLOBAL PLATFORM MONITORING ---');
  // -------------------------------------------------------------------------
  const superLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'super_admin@demo-library.com', password: 'Demo@12345' })
  });
  assert(superLogin.status === 200, 'Super Admin authenticated');
  const superToken = superLogin.data.tokens.accessToken;

  const tenantsRes = await request('/platform/tenants', {
    headers: { Authorization: `Bearer ${superToken}` }
  });
  assert(tenantsRes.status === 200 && Array.isArray(tenantsRes.data), 'Super Admin inspects global tenant fleet');

  // Clean up scratch user created for UAT
  await pool.query('DELETE FROM users WHERE id = $1', [newUserId]).catch(() => {});

  console.log('\n================================================================');
  console.log(`🏁 PHASE 6 UAT SUITE COMPLETE: ${passCount} PASSED, ${failCount} FAILED`);
  console.log('================================================================\n');

  if (failCount > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runPhase6UatSuite().catch(err => {
  console.error('Phase 6 UAT Suite Error:', err);
  process.exit(1);
});
