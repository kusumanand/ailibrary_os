// Automated Verification Test Suite for Dedicated Shelf Management Module
// Run with: node backend/scripts/test-shelves-suite.js

require('dotenv').config({ path: __dirname + '/../.env' });
const http = require('http');

const API_BASE = 'http://127.0.0.1:5000/api';

function request(method, path, payload, token, headers = {}) {
  return new Promise((resolve, reject) => {
    const dataStr = payload ? JSON.stringify(payload) : '';
    const reqHeaders = {
      'Content-Type': 'application/json',
      ...headers
    };
    if (dataStr) reqHeaders['Content-Length'] = Buffer.byteLength(dataStr);
    if (token) reqHeaders['Authorization'] = `Bearer ${token}`;

    const req = http.request(`${API_BASE}${path}`, { method, headers: reqHeaders }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        let body = null;
        if (data) {
          try { body = JSON.parse(data); } catch (e) { body = data; }
        }
        resolve({ status: res.statusCode, body });
      });
    });
    req.on('error', reject);
    if (dataStr) req.write(dataStr);
    req.end();
  });
}

async function runShelvesSuite() {
  console.log('🏛️ Starting Dedicated Shelf Management Verification Suite...\n');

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
    // 1. Login as Tenant Admin (Basic Tier)
    const adminLogin = await request('POST', '/auth/login', { email: 'admin.basic@demo-library.com', password: 'Demo@12345' });
    const adminToken = adminLogin.body?.tokens?.accessToken || adminLogin.body?.token;
    assert('Test 1: Tenant Admin Login', adminLogin.status === 200 && Boolean(adminToken));

    // Get Tenant Branches
    const branchesRes = await request('GET', '/branches', null, adminToken);
    const branchId = branchesRes.body?.[0]?.id;
    assert('Test 2: Fetch Tenant Branches', branchesRes.status === 200 && Boolean(branchId));

    // 2. Create Shelf A
    const shelfCodeA = `SH-TEST-A${Math.floor(100 + Math.random() * 900)}`;
    const createShelfARes = await request('POST', '/shelves', {
      branchId,
      floor: 'Ground Floor',
      section: 'Technology',
      rackNumber: 'R-01',
      name: 'Artificial Intelligence & Machine Learning',
      code: shelfCodeA,
      capacity: 5,
      description: 'Dedicated AI books shelf'
    }, adminToken);

    const shelfA = createShelfARes.body;
    assert('Test 3: Create Shelf with Code & Capacity', createShelfARes.status === 201 && shelfA?.code === shelfCodeA && shelfA?.capacity === 5);

    const shelfAId = shelfA?.id;

    // 3. Duplicate Shelf Code Rejection
    const dupCodeRes = await request('POST', '/shelves', {
      branchId,
      name: 'Duplicate Shelf',
      code: shelfCodeA,
      capacity: 10
    }, adminToken);
    assert('Test 4: Duplicate Shelf Code Rejection (409 Conflict)', dupCodeRes.status === 409 && dupCodeRes.body?.code === 'DUPLICATE_SHELF_CODE');

    // 4. Fetch Shelves List & Hierarchy
    const shelvesListRes = await request('GET', '/shelves', null, adminToken);
    assert('Test 5: List Shelves Endpoint', shelvesListRes.status === 200 && Array.isArray(shelvesListRes.body));

    const hierarchyRes = await request('GET', '/shelves/hierarchy', null, adminToken);
    assert('Test 6: Cascading Location Hierarchy Endpoint', hierarchyRes.status === 200 && Array.isArray(hierarchyRes.body));

    // 5. Create Book & Assign 3 copies to Shelf A
    const testIsbn = `978-${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    const createBookRes = await request('POST', '/books', {
      isbn: testIsbn,
      title: 'Artificial Intelligence: A Modern Approach',
      author: 'Stuart Russell & Peter Norvig',
      category: 'Computer Science',
      branchId,
      shelfId: shelfAId,
      count: 3
    }, adminToken);

    const book = createBookRes.body;
    assert('Test 7: Assign Book Copies to Target Shelf on Creation', createBookRes.status === 201 && book?.copies?.length === 3);

    const copy1Id = book?.copies?.[0]?.id;

    // 6. Verify Shelf A Occupancy (3 / 5 occupied, 2 available)
    const shelfADetailRes = await request('GET', `/shelves/${shelfAId}`, null, adminToken);
    assert('Test 8: Database Calculated Occupancy (3/5 occupied, 2 available)', shelfADetailRes.status === 200 && shelfADetailRes.body?.occupiedCopies === 3 && shelfADetailRes.body?.availableSpace === 2);

    // 7. Create Shelf B
    const shelfCodeB = `SH-TEST-B${Math.floor(100 + Math.random() * 900)}`;
    const createShelfBRes = await request('POST', '/shelves', {
      branchId,
      floor: 'First Floor',
      section: 'Reference',
      rackNumber: 'R-05',
      name: 'Advanced Robotics',
      code: shelfCodeB,
      capacity: 10
    }, adminToken);
    const shelfBId = createShelfBRes.body?.id;
    assert('Test 9: Create Target Destination Shelf B', createShelfBRes.status === 201 && Boolean(shelfBId));

    // 8. Move Copy 1 from Shelf A to Shelf B
    const moveRes = await request('POST', '/shelves/move-copy', {
      copyId: copy1Id,
      targetShelfId: shelfBId
    }, adminToken);
    assert('Test 10: Move Physical Book Copy to New Shelf Location', moveRes.status === 200 && moveRes.body?.shelfId === shelfBId);

    // 9. Re-verify Occupancies after Move (Shelf A has 2, Shelf B has 1)
    const shelfAAfterMove = await request('GET', `/shelves/${shelfAId}`, null, adminToken);
    const shelfBAfterMove = await request('GET', `/shelves/${shelfBId}`, null, adminToken);
    assert('Test 11: Occupancy Updated After Copy Movement', shelfAAfterMove.body?.occupiedCopies === 2 && shelfBAfterMove.body?.occupiedCopies === 1);

    // 10. Strict Cross-Tenant Isolation: Login as Tenant B and attempt to access Tenant A shelf
    const tenantBLogin = await request('POST', '/auth/login', { email: 'admin.standard@demo-library.com', password: 'Demo@12345' });
    const tenantBToken = tenantBLogin.body?.tokens?.accessToken || tenantBLogin.body?.token;

    const crossTenantShelfAccess = await request('GET', `/shelves/${shelfAId}`, null, tenantBToken);
    assert('Test 12: Strict Cross-Tenant Shelf Isolation (404 Not Found)', crossTenantShelfAccess.status === 404);

  } catch (err) {
    console.error('Test Suite Exception:', err);
  } finally {
    console.log(`\n======================================================`);
    console.log(`SHELVES MANAGEMENT TEST SUMMARY: PASS=${passCount} | FAIL=${failCount}`);
    console.log(`======================================================\n`);
    process.exit(failCount > 0 ? 1 : 0);
  }
}

runShelvesSuite();
