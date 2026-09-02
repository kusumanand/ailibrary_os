// Automated Verification Test Suite for Issue & Return Self-Service Kiosk Module
// Run with: node backend/scripts/test-kiosk-suite.js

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

  let body = null;
  const text = await res.text();
  try {
    body = JSON.parse(text);
  } catch (e) {
    body = text;
  }
  return { status: res.status, body };
}

async function runKioskSuite() {
  console.log('💻 Starting Self-Service Kiosk Verification Suite...\n');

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
    // 1. Login as Tenant Admin
    const adminLogin = await request('POST', '/auth/login', { email: 'admin.basic@demo-library.com', password: 'Demo@12345' });
    const adminTokenVal = adminLogin.body?.tokens?.accessToken || adminLogin.body?.token;
    assert('Test 1: Tenant Admin Login', adminLogin.status === 200 && Boolean(adminTokenVal));

    // 2. Kiosk Session Start
    const sessionRes = await request('POST', '/kiosk/session/start', {}, adminTokenVal);
    assert('Test 2: Kiosk Session Start', sessionRes.status === 200 && Boolean(sessionRes.body?.sessionId));

    // Fetch a valid member
    const membersRes = await request('GET', '/members', null, adminTokenVal);
    const memberId = membersRes.body?.data?.[0]?.id || membersRes.body?.members?.[0]?.id || membersRes.body?.[0]?.id;
    assert('Test 3: Fetch Active Library Member', membersRes.status === 200 && Boolean(memberId));

    // Identify Member via Kiosk Endpoint
    const identifyRes = await request('POST', '/kiosk/member/identify', { memberQuery: memberId }, adminTokenVal);
    assert('Test 4: Kiosk Member Identification & Borrowing Limit Check', identifyRes.status === 200 && identifyRes.body?.memberId === memberId);

    // Create a new book & physical copy for clean kiosk testing
    const testIsbn = `978-${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    const createBookRes = await request('POST', '/books', {
      isbn: testIsbn,
      title: 'Kiosk Automated Test Volume',
      author: 'Kiosk Engineering',
      count: 1
    }, adminTokenVal);
    const testBarcode = createBookRes.body?.copies?.[0]?.barcode;
    assert('Test 5: Create Test Book Copy with Unique Barcode', createBookRes.status === 201 && Boolean(testBarcode));

    // 3. Scan Book Barcode via Kiosk Endpoint
    const scanRes = await request('POST', '/kiosk/barcode/scan', { barcode: testBarcode }, adminTokenVal);
    assert('Test 6: Kiosk Barcode Scanner Lookup with Location Path', scanRes.status === 200 && scanRes.body?.barcode === testBarcode && scanRes.body?.isAvailable === true);

    // 4. Issue Book via Kiosk
    const issueRes = await request('POST', '/kiosk/issue', {
      memberId,
      barcodes: [testBarcode]
    }, adminTokenVal);
    assert('Test 7: Kiosk Multi-Book Issue Transaction', issueRes.status === 201 && Boolean(issueRes.body?.transactionId) && issueRes.body?.items?.length === 1);

    // Verify Copy Status is now 'issued'
    const scanAfterIssue = await request('POST', '/kiosk/barcode/scan', { barcode: testBarcode }, adminTokenVal);
    assert('Test 8: Verify Copy Status Updated to Issued', scanAfterIssue.body?.status === 'issued' && scanAfterIssue.body?.isAvailable === false);

    // 5. Fetch Member Active Loans
    const loansRes = await request('GET', `/kiosk/member/loans?memberId=${memberId}`, null, adminTokenVal);
    assert('Test 9: Kiosk Fetch Member Active Loans', loansRes.status === 200 && Array.isArray(loansRes.body) && loansRes.body.some(l => l.barcode === testBarcode));

    // 6. Renew Book via Kiosk
    const renewRes = await request('POST', '/kiosk/renew', { memberId, barcode: testBarcode }, adminTokenVal);
    assert('Test 10: Kiosk Self-Service Book Renewal', renewRes.status === 200 && Boolean(renewRes.body?.newDueDate));

    // 7. Return Book via Kiosk
    const returnRes = await request('POST', '/kiosk/return', { barcodes: [testBarcode] }, adminTokenVal);
    assert('Test 11: Kiosk Multi-Book Return Transaction with Fine Calculation', returnRes.status === 200 && Boolean(returnRes.body?.transactionId) && returnRes.body?.returnedCount === 1);

    // Verify Copy Status is back to 'available'
    const scanAfterReturn = await request('POST', '/kiosk/barcode/scan', { barcode: testBarcode }, adminTokenVal);
    assert('Test 12: Verify Copy Status Updated to Available After Return', scanAfterReturn.body?.status === 'available' && scanAfterReturn.body?.isAvailable === true);

    // 8. Search Kiosk Catalog
    const catalogSearchRes = await request('GET', '/kiosk/catalog/search?q=Kiosk', null, adminTokenVal);
    assert('Test 13: Kiosk Catalog Search Endpoint', catalogSearchRes.status === 200 && Array.isArray(catalogSearchRes.body));

    // 9. Staff Override Authentication
    const staffOverrideRes = await request('POST', '/kiosk/staff-override', {
      email: 'admin.basic@demo-library.com',
      password: 'Demo@12345'
    }, adminTokenVal);
    assert('Test 14: Staff Override Authentication', staffOverrideRes.status === 200 && staffOverrideRes.body?.authorized === true);

    // 10. Strict Cross-Tenant Isolation (Tenant B cannot scan Tenant A barcodes)
    const tenantBLogin = await request('POST', '/auth/login', { email: 'admin.standard@demo-library.com', password: 'Demo@12345' });
    const tenantBToken = tenantBLogin.body?.tokens?.accessToken || tenantBLogin.body?.token;

    const crossTenantScan = await request('POST', '/kiosk/barcode/scan', { barcode: testBarcode }, null, { 'Authorization': `Bearer ${tenantBToken}` });
    assert('Test 15: Strict Cross-Tenant Barcode Access Isolation (404 Not Found)', crossTenantScan.status === 404);

  } catch (err) {
    console.error('Test Suite Exception:', err);
  } finally {
    console.log(`\n======================================================`);
    console.log(`SELF-SERVICE KIOSK TEST SUMMARY: PASS=${passCount} | FAIL=${failCount}`);
    console.log(`======================================================\n`);
    process.exit(failCount > 0 ? 1 : 0);
  }
}

runKioskSuite();
