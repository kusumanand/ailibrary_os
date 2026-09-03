// Automated Verification Test Suite for DRM Digital Library Module
// Run with: node backend/scripts/test-digital-suite.js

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

async function runDigitalSuite() {
  console.log('🔒 Starting DRM Digital Library Verification Suite...\n');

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
    // 1. Tenant Admin Login (Premium Tenant with DRM Digital Feature)
    const adminLogin = await request('POST', '/auth/login', { email: 'admin.premium@demo-library.com', password: 'Demo@12345' });
    const adminToken = adminLogin.body?.tokens?.accessToken || adminLogin.body?.token;
    assert('Test 1: Tenant Admin Login (Premium DRM Plan)', adminLogin.status === 200 && Boolean(adminToken));

    // 2. Fetch Digital Library Dashboard Aggregated Metrics
    const statsRes = await request('GET', '/digital/dashboard', null, adminToken);
    assert('Test 2: Digital Library Dashboard Metrics', statsRes.status === 200 && typeof statsRes.body?.totalDigitalBooks === 'number');

    // 3. Add a New Digital Publication
    const bookTitle = `Atomic Habits DRM Test ${Date.now().toString().slice(-4)}`;
    const createRes = await request('POST', '/digital/books', {
      title: bookTitle,
      author: 'James Clear',
      category: 'Self-Help',
      fileFormat: 'pdf',
      maxSeats: 2,
      leaseHours: 24,
      allowDownload: false,
      allowPrint: false,
      allowCopy: false
    }, adminToken);
    const digitalBookId = createRes.body?.id;
    assert('Test 3: Add Digital Publication Asset with DRM Rules', createRes.status === 201 && Boolean(digitalBookId));

    // 4. Allocate Digital License Seats
    const licRes = await request('POST', '/digital/licenses', {
      digitalBookId: digitalBookId,
      totalSeats: 2
    }, adminToken);
    assert('Test 4: Allocate Digital Publication Seats License', licRes.status === 201 && Boolean(licRes.body?.licenseCode));

    // 5. Request DRM Token Reading Session
    const sessionRes = await request('POST', '/digital/reader/session', {
      digitalBookId: digitalBookId
    }, adminToken);
    const sessionId = sessionRes.body?.session?.id;
    const sessionToken = sessionRes.body?.session?.token;
    assert('Test 5: Request DRM Token-Bound Reading Session', (sessionRes.status === 201 || sessionRes.status === 200) && Boolean(sessionId) && Boolean(sessionToken));

    // 6. Send Session Heartbeat & Update Progress
    const heartbeatRes = await request('POST', `/digital/reader/session/${sessionId}/heartbeat`, {
      currentPage: 15,
      readingPercent: 5
    }, adminToken);
    assert('Test 6: Send Reader Progress Heartbeat', heartbeatRes.status === 200 && heartbeatRes.body?.currentPage === 15);

    // 7. Secure DRM Content Delivery Stream
    const contentRes = await request('GET', `/digital/reader/session/${sessionId}/content`, null, adminToken);
    assert('Test 7: Secure DRM Content Stream with Dynamic Watermark', contentRes.status === 200 && Boolean(contentRes.body?.watermarkText));

    // 8. End DRM Reading Session & Release Seat
    const endRes = await request('POST', `/digital/reader/session/${sessionId}/end`, {}, adminToken);
    assert('Test 8: End DRM Session & Recycle License Seat', endRes.status === 200 && endRes.body?.ended === true);

    // 9. List Digital Licenses
    const listLicRes = await request('GET', '/digital/licenses', null, adminToken);
    assert('Test 9: List Digital Licenses Endpoint', listLicRes.status === 200 && Array.isArray(listLicRes.body));

    // 10. Export Digital Catalog CSV Endpoint
    const exportRes = await request('GET', '/digital/export/csv', null, adminToken);
    assert('Test 10: Export Digital Catalog CSV Endpoint', exportRes.status === 200 && typeof exportRes.body === 'string' && exportRes.body.includes('Title'));

    // 11. Strict Cross-Tenant Isolation Check
    const tenantBLogin = await request('POST', '/auth/login', { email: 'admin.basic@demo-library.com', password: 'Demo@12345' });
    const tenantBToken = tenantBLogin.body?.tokens?.accessToken || tenantBLogin.body?.token;

    const crossTenantRes = await request('GET', `/digital/reader/session/${sessionId}/content`, null, tenantBToken);
    assert('Test 11: Strict Cross-Tenant DRM Session Isolation (403 Forbidden)', crossTenantRes.status === 403);

  } catch (err) {
    console.error('Test Suite Exception:', err);
  } finally {
    console.log(`\n======================================================`);
    console.log(`DRM DIGITAL LIBRARY TEST SUMMARY: PASS=${passCount} | FAIL=${failCount}`);
    console.log(`======================================================\n`);
    process.exit(failCount > 0 ? 1 : 0);
  }
}

runDigitalSuite();
