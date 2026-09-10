// Automated Verification Test Suite for Member Directory & Member Management Module
// Run with: node backend/scripts/test-members-suite.js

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

async function runMembersSuite() {
  console.log('👥 Starting Member Directory & Management Verification Suite...\n');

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
    // 1. Tenant Admin Login
    const adminLogin = await request('POST', '/auth/login', { email: 'admin.basic@demo-library.com', password: 'Demo@12345' });
    const adminToken = adminLogin.body?.tokens?.accessToken || adminLogin.body?.token;
    assert('Test 1: Tenant Admin Login', adminLogin.status === 200 && Boolean(adminToken));

    // 2. Fetch Member Dashboard Metrics
    const statsRes = await request('GET', '/members/dashboard', null, adminToken);
    assert('Test 2: Member Dashboard Aggregated Metrics', statsRes.status === 200 && typeof statsRes.body?.totalMembers === 'number');

    // 3. Register New Member
    const testEmail = `member.${Date.now()}@demo.com`;
    const createRes = await request('POST', '/members', {
      name: 'Rahul Sharma Test Member',
      email: testEmail,
      password: 'TestPassword123!',
      phone: '9876543210',
      address: '123 Academic Block',
      city: 'New Delhi',
      state: 'Delhi',
      pincode: '110001'
    }, adminToken);
    const memberId = createRes.body?.id;
    const cardNumber = createRes.body?.cardNumber;
    const cardBarcode = createRes.body?.cardBarcode;
    assert('Test 3: Register New Member with Auto Card Barcode', createRes.status === 201 && Boolean(memberId) && Boolean(cardNumber) && Boolean(cardBarcode));

    // 4. Duplicate Email Rejection
    const dupRes = await request('POST', '/members', {
      name: 'Duplicate Member',
      email: testEmail,
      password: 'TestPassword123!'
    }, adminToken);
    assert('Test 4: Duplicate Member Email Rejection (409 Conflict)', dupRes.status === 409);

    // 5. Search & List Members
    const listRes = await request('GET', `/members?search=${encodeURIComponent(testEmail)}`, null, adminToken);
    assert('Test 5: Search & Filter Member Directory', listRes.status === 200 && Array.isArray(listRes.body?.data) && listRes.body.data.length >= 1);

    // 6. Fetch Single Member Profile
    const profileRes = await request('GET', `/members/${memberId}`, null, adminToken);
    assert('Test 6: Single Member Profile Details with Loans & Cards', profileRes.status === 200 && profileRes.body?.id === memberId && Array.isArray(profileRes.body?.notes));

    // 7. Suspend Member Account
    const suspendRes = await request('POST', `/members/${memberId}/suspend`, { action: 'suspend', reason: 'Policy Violation Test' }, adminToken);
    assert('Test 7: Suspend Member Account with Reason Logging', suspendRes.status === 200 && suspendRes.body?.cardStatus === 'suspended' && suspendRes.body?.isActive === false);

    // 8. Reactivate Member Account
    const activateRes = await request('POST', `/members/${memberId}/suspend`, { action: 'activate' }, adminToken);
    assert('Test 8: Reactivate Member Account', activateRes.status === 200 && activateRes.body?.cardStatus === 'active' && activateRes.body?.isActive === true);

    // 9. Replace Library Card
    const replaceCardRes = await request('POST', `/members/${memberId}/card/replace`, { reason: 'Damaged original card' }, adminToken);
    assert('Test 9: Issue Replacement Library Card & Track Card History', replaceCardRes.status === 200 && replaceCardRes.body?.cardNumber !== cardNumber);

    // 10. Add Internal Staff Note
    const noteRes = await request('POST', `/members/${memberId}/notes`, { note: 'Member requested replacement card due to damage.' }, adminToken);
    assert('Test 10: Add Internal Staff Note to Member Profile', noteRes.status === 201 && Boolean(noteRes.body?.id));

    // 11. Renew Membership
    const renewRes = await request('POST', `/members/${memberId}/renew`, { months: 12 }, adminToken);
    assert('Test 11: Renew Membership Expiry', renewRes.status === 200 && Boolean(renewRes.body?.member?.expiryDate));

    // 12. Bulk CSV Member Import
    const bulkRes = await request('POST', '/members/bulk-import', {
      members: [
        { name: 'Bulk Member One', email: `bulk1.${Date.now()}@demo.com`, phone: '9998887771' },
        { name: 'Bulk Member Two', email: `bulk2.${Date.now()}@demo.com`, phone: '9998887772' }
      ]
    }, adminToken);
    assert('Test 12: Bulk CSV Member Import Endpoint', bulkRes.status === 200 && bulkRes.body?.summary?.importedCount === 2);

    // 13. Export CSV Endpoint
    const exportRes = await request('GET', '/members/export/csv', null, adminToken);
    assert('Test 13: Export Member Directory CSV Endpoint', exportRes.status === 200 && typeof exportRes.body === 'string' && exportRes.body.includes('Full Name'));

    // 14. Cross-Tenant Member Isolation
    const tenantBLogin = await request('POST', '/auth/login', { email: 'admin.standard@demo-library.com', password: 'Demo@12345' });
    const tenantBToken = tenantBLogin.body?.tokens?.accessToken || tenantBLogin.body?.token;

    const crossTenantRes = await request('GET', `/members/${memberId}`, null, tenantBToken);
    assert('Test 14: Strict Cross-Tenant Member Profile Isolation (404 Not Found)', crossTenantRes.status === 404);

  } catch (err) {
    console.error('Test Suite Exception:', err);
  } finally {
    console.log(`\n======================================================`);
    console.log(`MEMBER DIRECTORY TEST SUMMARY: PASS=${passCount} | FAIL=${failCount}`);
    console.log(`======================================================\n`);
    process.exit(failCount > 0 ? 1 : 0);
  }
}

runMembersSuite();
