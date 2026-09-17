// Automated Verification Test Suite for ERP & Procurement Pagination
// Run with: node backend/scripts/test-erp-pagination.js

require('dotenv').config({ path: __dirname + '/../.env' });

const API_BASE = 'http://127.0.0.1:5000/api';

async function request(method, path, payload, token, headers = {}) {
  const reqHeaders = {
    'Content-Type': 'application/json',
    ...headers
  };
  if (token) reqHeaders['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: reqHeaders,
    body: payload ? JSON.stringify(payload) : undefined
  });

  let body = null;
  const text = await res.text();
  try {
    body = JSON.parse(text);
  } catch (e) {
    body = text;
  }
  return { status: res.status, body };
}

async function runErpPaginationSuite() {
  console.log('📦 Starting ERP & Procurement Server-Side Pagination Test Suite...\n');

  let passCount = 0;
  let failCount = 0;

  function assert(name, condition, extra = '') {
    if (condition) {
      passCount++;
      console.log(`  ✅ [PASS] ${name}`);
    } else {
      failCount++;
      console.error(`  ❌ [FAIL] ${name} ${extra ? `(${extra})` : ''}`);
    }
  }

  try {
    // 1. Tenant Admin Login
    const adminLogin = await request('POST', '/auth/login', {
      email: 'admin.standard@demo-library.com',
      password: 'Demo@12345'
    });
    const adminToken = adminLogin.body?.tokens?.accessToken || adminLogin.body?.token;
    assert('Test 1: Tenant Admin Login', adminLogin.status === 200 && Boolean(adminToken));

    // 2. Publisher Directory - Server-side pagination with default limit (10)
    const pubPage1 = await request('GET', '/erp/publishers?page=1&limit=10', null, adminToken);
    assert(
      'Test 2: Publisher Directory paginated structure (data array + pagination meta)',
      pubPage1.status === 200 &&
      Array.isArray(pubPage1.body?.data) &&
      pubPage1.body?.pagination?.page === 1 &&
      pubPage1.body?.pagination?.limit === 10 &&
      typeof pubPage1.body?.pagination?.total === 'number' &&
      typeof pubPage1.body?.pagination?.totalPages === 'number',
      JSON.stringify(pubPage1.body)
    );

    // 3. Publisher Directory - Limit selector (25 and 50)
    const pubPageLimit25 = await request('GET', '/erp/publishers?page=1&limit=25', null, adminToken);
    assert(
      'Test 3: Publisher Directory limit=25 selector',
      pubPageLimit25.status === 200 &&
      pubPageLimit25.body?.pagination?.limit === 25
    );

    const pubPageLimit50 = await request('GET', '/erp/publishers?page=1&limit=50', null, adminToken);
    assert(
      'Test 4: Publisher Directory limit=50 selector',
      pubPageLimit50.status === 200 &&
      pubPageLimit50.body?.pagination?.limit === 50
    );

    // 4. Publisher Directory - Search filtering with pagination
    const testPubName = `Pagination Test Pub ${Date.now().toString().slice(-4)}`;
    const createPub = await request('POST', '/erp/publishers', {
      name: testPubName,
      contactPerson: 'Pagination Tester',
      email: `pagetest_${Date.now()}@example.com`,
      paymentTerms: 'Net 15'
    }, adminToken);
    assert('Test 5: Create test publisher for search check', createPub.status === 201 && Boolean(createPub.body?.id));

    const pubSearchRes = await request('GET', `/erp/publishers?paginate=true&page=1&limit=10&search=${encodeURIComponent(testPubName)}`, null, adminToken);
    assert(
      'Test 6: Publisher Directory search returns filtered paginated results',
      pubSearchRes.status === 200 &&
      Array.isArray(pubSearchRes.body?.data) &&
      pubSearchRes.body?.data.length >= 1 &&
      pubSearchRes.body?.data.some(p => p.name === testPubName) &&
      pubSearchRes.body?.pagination?.total >= 1
    );

    // 5. Publisher Directory - Legacy unpaginated fallback
    const pubLegacy = await request('GET', '/erp/publishers', null, adminToken);
    assert(
      'Test 7: Publisher Directory backward-compatible raw array fallback (unpaginated)',
      pubLegacy.status === 200 &&
      Array.isArray(pubLegacy.body) &&
      !pubLegacy.body.pagination
    );

    // 6. Purchase Orders - Server-side pagination with default limit (10)
    const poPage1 = await request('GET', '/erp/purchase-orders?page=1&limit=10', null, adminToken);
    assert(
      'Test 8: Purchase Orders paginated structure (data array + pagination meta)',
      poPage1.status === 200 &&
      Array.isArray(poPage1.body?.data) &&
      poPage1.body?.pagination?.page === 1 &&
      poPage1.body?.pagination?.limit === 10 &&
      typeof poPage1.body?.pagination?.total === 'number' &&
      typeof poPage1.body?.pagination?.totalPages === 'number',
      JSON.stringify(poPage1.body)
    );

    // 7. Purchase Orders - Limit selector (25 and 50)
    const poLimit25 = await request('GET', '/erp/purchase-orders?page=1&limit=25', null, adminToken);
    assert(
      'Test 9: Purchase Orders limit=25 selector',
      poLimit25.status === 200 &&
      poLimit25.body?.pagination?.limit === 25
    );

    const poLimit50 = await request('GET', '/erp/purchase-orders?page=1&limit=50', null, adminToken);
    assert(
      'Test 10: Purchase Orders limit=50 selector',
      poLimit50.status === 200 &&
      poLimit50.body?.pagination?.limit === 50
    );

    // 8. Create PO and check pagination update
    const createdPO = await request('POST', '/erp/purchase-orders', {
      vendorId: createPub.body.id,
      items: `Test Pagination Book Set ${Date.now().toString().slice(-4)}`,
      amount: 500.00
    }, adminToken);
    assert('Test 11: Create test purchase order', createdPO.status === 201 && Boolean(createdPO.body?.poNumber));

    // 9. Purchase Orders - Search filter with pagination
    const poSearchRes = await request(
      'GET',
      `/erp/purchase-orders?paginate=true&page=1&limit=10&search=${encodeURIComponent(createdPO.body.poNumber)}`,
      null,
      adminToken
    );
    assert(
      'Test 12: Purchase Orders search by PO number returns paginated match',
      poSearchRes.status === 200 &&
      Array.isArray(poSearchRes.body?.data) &&
      poSearchRes.body?.data.length === 1 &&
      poSearchRes.body?.data[0].poNumber === createdPO.body.poNumber &&
      poSearchRes.body?.pagination?.total === 1
    );

    // 10. Purchase Orders - Status filter with pagination
    const poStatusRes = await request(
      'GET',
      `/erp/purchase-orders?paginate=true&page=1&limit=10&status=approved`,
      null,
      adminToken
    );
    assert(
      'Test 13: Purchase Orders status filter returns matching paginated records',
      poStatusRes.status === 200 &&
      Array.isArray(poStatusRes.body?.data) &&
      poStatusRes.body?.data.every(po => po.status === 'approved' || po.status === 'APPROVED')
    );

    // 11. Purchase Orders - Legacy unpaginated fallback
    const poLegacy = await request('GET', '/erp/purchase-orders', null, adminToken);
    assert(
      'Test 14: Purchase Orders backward-compatible raw array fallback (unpaginated)',
      poLegacy.status === 200 &&
      Array.isArray(poLegacy.body) &&
      !poLegacy.body.pagination
    );

  } catch (err) {
    console.error('Test Suite Exception:', err);
  } finally {
    console.log(`\n======================================================`);
    console.log(`ERP PAGINATION TEST SUMMARY: PASS=${passCount} | FAIL=${failCount}`);
    console.log(`======================================================\n`);
    process.exit(failCount > 0 ? 1 : 0);
  }
}

runErpPaginationSuite();
