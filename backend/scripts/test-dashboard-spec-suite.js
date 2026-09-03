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

    const url = new URL(API_BASE + path);
    const req = http.request(
      {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname + url.search,
        method,
        headers: reqHeaders
      },
      (res) => {
        let raw = '';
        res.on('data', (c) => (raw += c));
        res.on('end', () => {
          let parsed;
          try {
            parsed = raw ? JSON.parse(raw) : null;
          } catch {
            parsed = raw;
          }
          resolve({ status: res.statusCode, data: parsed, headers: res.headers });
        });
      }
    );

    req.on('error', reject);
    if (dataStr) req.write(dataStr);
    req.end();
  });
}

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ [PASS] ${message}`);
    passed++;
  } else {
    console.error(`  ❌ [FAIL] ${message}`);
    failed++;
  }
}

async function run() {
  console.log('🏛️ Starting Tenant Admin Dashboard Specification Test Suite...\n');

  try {
    // 1. Log in Tenant Admin
    const loginRes = await request('POST', '/auth/login', {
      email: 'admin.basic@demo-library.com',
      password: 'Demo@12345'
    });
    const adminToken = loginRes.data?.tokens?.accessToken || loginRes.data?.token;
    assert(loginRes.status === 200 && Boolean(adminToken), 'Tenant Admin Login');

    // 2. GET /api/dashboard (Consolidated Executive Overview)
    const dashRes = await request('GET', '/dashboard?range=30d', null, adminToken);
    assert(dashRes.status === 200 && typeof dashRes.data?.totalBooks === 'number', 'GET /api/dashboard (Consolidated Overview)');
    assert(typeof dashRes.data?.totalMembers === 'number', 'Member metric included');
    assert(typeof dashRes.data?.totalStaff === 'number', 'Staff metric included');
    assert(typeof dashRes.data?.totalGuests === 'number', 'Guest metric included');
    assert(Array.isArray(dashRes.data?.branches), 'Branch performance array included');

    // 3. GET /api/dashboard/circulation
    const circRes = await request('GET', '/dashboard/circulation?days=30', null, adminToken);
    assert(circRes.status === 200 && Array.isArray(circRes.data?.activity), 'GET /api/dashboard/circulation');

    // 4. GET /api/dashboard/members
    const memRes = await request('GET', '/dashboard/members', null, adminToken);
    assert(memRes.status === 200 && memRes.data?.members, 'GET /api/dashboard/members');

    // 5. GET /api/dashboard/inventory
    const invRes = await request('GET', '/dashboard/inventory', null, adminToken);
    assert(invRes.status === 200 && invRes.data?.inventory, 'GET /api/dashboard/inventory');

    // 6. GET /api/dashboard/branches
    const branchRes = await request('GET', '/dashboard/branches', null, adminToken);
    assert(branchRes.status === 200 && Array.isArray(branchRes.data?.branches), 'GET /api/dashboard/branches');

    // 7. GET /api/dashboard/staff
    const staffRes = await request('GET', '/dashboard/staff', null, adminToken);
    assert(staffRes.status === 200 && staffRes.data?.staff, 'GET /api/dashboard/staff');

    // 8. GET /api/dashboard/guests
    const guestRes = await request('GET', '/dashboard/guests', null, adminToken);
    assert(guestRes.status === 200 && typeof guestRes.data?.totalGuests === 'number', 'GET /api/dashboard/guests');

    // 9. GET /api/dashboard/finance
    const finRes = await request('GET', '/dashboard/finance', null, adminToken);
    assert(finRes.status === 200 && typeof finRes.data?.outstandingFines === 'number', 'GET /api/dashboard/finance');

    // 10. GET /api/dashboard/alerts
    const alertRes = await request('GET', '/dashboard/alerts', null, adminToken);
    assert(alertRes.status === 200 && Array.isArray(alertRes.data?.alerts), 'GET /api/dashboard/alerts');

    // 11. GET /api/dashboard/activity
    const actRes = await request('GET', '/dashboard/activity', null, adminToken);
    assert(actRes.status === 200 && Array.isArray(actRes.data?.transactions), 'GET /api/dashboard/activity');

    // 12. GET /api/dashboard/ai-insights
    const aiRes = await request('GET', '/dashboard/ai-insights', null, adminToken);
    assert(aiRes.status === 200 && Array.isArray(aiRes.data?.recommendations), 'GET /api/dashboard/ai-insights');

    // 13. Security: Member Blocked from Admin Dashboard endpoints
    const memberLogin = await request('POST', '/auth/login', {
      email: 'john.doe@example.com',
      password: 'password123'
    });
    if (memberLogin.status === 200 && memberLogin.data?.token) {
      const memberToken = memberLogin.data.token;
      const memBlockedRes = await request('GET', '/dashboard/staff', null, memberToken);
      assert(memBlockedRes.status === 403, 'Member Blocked from Staff Dashboard Telemetry');
    }

    console.log('\n======================================================');
    console.log(`DASHBOARD TEST SUMMARY: PASS=${passed} | FAIL=${failed}`);
    console.log('======================================================\n');

    if (failed > 0) process.exit(1);
  } catch (err) {
    console.error('Fatal test error:', err);
    process.exit(1);
  }
}

run();
