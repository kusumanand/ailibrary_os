// Automated Verification Test Suite for Multi-Branch Management Module
// Run with: node backend/scripts/test-branches-suite.js

require('dotenv').config({ path: __dirname + '/../.env' });
const http = require('http');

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

  const contentType = res.headers.get('content-type') || '';
  let body = null;
  if (contentType.includes('application/json')) {
    body = await res.json();
  } else {
    body = await res.text();
  }

  return { status: res.status, body };
}

async function runBranchesSuite() {
  console.log('🌿 Starting Multi-Branch Management Verification Suite...\n');

  let passCount = 0;
  let failCount = 0;

  function assert(name, condition) {
    if (condition) {
      passCount++;
      console.log(`  ✅ [PASS] ${name}`);
    } else {
      failCount++;
      console.error(`  ❌ [FAIL] ${name}`);
    }
  }

  try {
    // 1. Tenant Admin Login (Standard Tenant with Multi-Branch Support)
    const adminLogin = await request('POST', '/auth/login', { email: 'admin.standard@demo-library.com', password: 'Demo@12345' });
    const adminToken = adminLogin.body?.tokens?.accessToken || adminLogin.body?.token;
    assert('Test 1: Tenant Admin Login (Standard Multi-Branch Plan)', adminLogin.status === 200 && Boolean(adminToken));

    // 2. Fetch Branch Dashboard Aggregated Metrics
    const statsRes = await request('GET', '/branches/dashboard', null, adminToken);
    assert('Test 2: Branch Dashboard Aggregated Metrics', statsRes.status === 200 && typeof statsRes.body?.totalBranches === 'number');

    // 3. Create a New Branch
    const branchCode = `BR-TEST-${Date.now().toString().slice(-4)}`;
    const createRes = await request('POST', '/branches', {
      name: 'City Central Branch Test',
      code: branchCode,
      address: '100 Central Boulevard',
      city: 'Metropolis',
      branchType: 'academic'
    }, adminToken);
    const branchId = createRes.body?.id;
    assert('Test 3: Create New Branch Location', createRes.status === 201 && Boolean(branchId));

    // 4. Duplicate Branch Code Rejection
    const dupRes = await request('POST', '/branches', {
      name: 'Duplicate Branch',
      code: branchCode
    }, adminToken);
    assert('Test 4: Duplicate Branch Code Rejection (409 Conflict)', dupRes.status === 409);

    // 5. Search & List Branch Directory
    const listRes = await request('GET', `/branches?search=${encodeURIComponent(branchCode)}`, null, adminToken);
    assert('Test 5: Search & Filter Branch Directory List', listRes.status === 200 && Array.isArray(listRes.body) && listRes.body.length >= 1);

    // 6. Fetch Single Branch Details
    const detailsRes = await request('GET', `/branches/${branchId}`, null, adminToken);
    assert('Test 6: Fetch Single Branch Details & Staff List', detailsRes.status === 200 && detailsRes.body?.id === branchId);

    // 7. Update Branch Configuration
    const updateRes = await request('PUT', `/branches/${branchId}`, {
      name: 'City Central Branch Updated',
      code: branchCode,
      city: 'Metropolis City'
    }, adminToken);
    assert('Test 7: Update Branch Details & Location Info', updateRes.status === 200 && updateRes.body?.name === 'City Central Branch Updated');

    // 8. Fetch Master Books & Physical Copies for Transfer Test
    const booksRes = await request('GET', '/books', null, adminToken);
    let bookId = booksRes.body?.books?.[0]?.id || booksRes.body?.data?.[0]?.id || booksRes.body?.[0]?.id;
    if (!bookId) {
      const newBook = await request('POST', '/books', {
        title: 'Branch Transfer Test Master',
        isbn: `978-0-${Date.now().toString().slice(-9)}`,
        author: 'Branch Author',
        totalCopies: 1
      }, adminToken);
      bookId = newBook.body?.book?.id || newBook.body?.id;
    }
      // Create copy in main branch
      const copyBarcode = `BAR-TRF-${Date.now().toString().slice(-6)}`;
      const copyRes = await request('POST', `/books/${bookId}/copies`, {
        barcode: copyBarcode,
        condition: 'good',
        status: 'available'
      }, adminToken);

      const copyId = copyRes.body?.id;

      if (copyId) {
        // 9. Request Copy Transfer to new Branch
        const trfReq = await request('POST', '/branches/transfers', {
          copyBarcode: copyBarcode,
          toBranchId: branchId,
          reason: 'Automated Test Inventory Rebalance'
        }, adminToken);
        const trfId = trfReq.body?.id;
        assert('Test 8: Request Cross-Branch Copy Transfer', trfReq.status === 201 && Boolean(trfId));

        // 10. Receive Copy Transfer
        const statusRes = await request('POST', `/branches/transfers/${trfId}/status`, {
          status: 'received'
        }, adminToken);
        assert('Test 9: Receive Copy Transfer & Update Copy Branch ID', statusRes.status === 200 && statusRes.body?.status === 'received');
      }

    // 11. List Cross-Branch Transfers Pipeline
    const listTrfRes = await request('GET', '/branches/transfers', null, adminToken);
    assert('Test 10: List Cross-Branch Copy Transfer Pipeline', listTrfRes.status === 200 && Array.isArray(listTrfRes.body));

    // 12. Export Branch CSV Endpoint
    const exportRes = await request('GET', '/branches/export/csv', null, adminToken);
    assert('Test 11: Export Branch Directory CSV Endpoint', exportRes.status === 200 && typeof exportRes.body === 'string' && exportRes.body.includes('Branch Name'));

    // 13. Cross-Tenant Branch Isolation
    const tenantBLogin = await request('POST', '/auth/login', { email: 'admin.basic@demo-library.com', password: 'Demo@12345' });
    const tenantBToken = tenantBLogin.body?.tokens?.accessToken || tenantBLogin.body?.token;

    const crossTenantRes = await request('GET', `/branches/${branchId}`, null, tenantBToken);
    assert('Test 12: Strict Cross-Tenant Branch Isolation (404 Not Found)', crossTenantRes.status === 404);

  } catch (err) {
    console.error('Test Suite Exception:', err);
  } finally {
    console.log(`\n======================================================`);
    console.log(`MULTI-BRANCH MANAGEMENT TEST SUMMARY: PASS=${passCount} | FAIL=${failCount}`);
    console.log(`======================================================\n`);
    process.exit(failCount > 0 ? 1 : 0);
  }
}

runBranchesSuite();
