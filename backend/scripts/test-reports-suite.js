// Automated Verification Test Suite for Reports & Analytics Module
// Run with: node backend/scripts/test-reports-suite.js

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


async function runReportsSuite() {
  console.log('📈 Starting Complete Reports & Analytics Verification Suite...\n');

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

    // 2. Reports Overview Telemetry
    const overviewRes = await request('GET', '/analytics/overview?dateRange=30days', null, adminToken);
    assert('Test 2: Reports Overview Telemetry & Real KPIs', overviewRes.status === 200 && typeof overviewRes.body?.totalCopies === 'number');

    // 3. Circulation Ledger & Overdue Reports
    const circRes = await request('GET', '/analytics/reports/circulation', null, adminToken);
    assert('Test 3: Circulation Transaction Ledger & Overdue Reports', circRes.status === 200 && Array.isArray(circRes.body));

    // 4. Inventory Status & Shelf Capacity Reports
    const invRes = await request('GET', '/analytics/reports/inventory', null, adminToken);
    assert('Test 4: Inventory Status & Shelf Capacity Telemetry', invRes.status === 200 && Boolean(invRes.body?.summary));

    // 5. Book Catalog & Popularity Ranking Report
    const catRes = await request('GET', '/analytics/reports/books-catalog', null, adminToken);
    assert('Test 5: Book Catalog & Dead Stock Reports', catRes.status === 200 && Array.isArray(catRes.body?.popularBooks));

    // 6. Member Directory & Activity Report
    const memRes = await request('GET', '/analytics/reports/members-directory', null, adminToken);
    assert('Test 6: Member Directory & Activity Roster', memRes.status === 200 && Array.isArray(memRes.body));

    // 7. Staff Operational Activity Report
    const staffRes = await request('GET', '/analytics/reports/staff-activity', null, adminToken);
    assert('Test 7: Staff Operational Activity Report', staffRes.status === 200 && Array.isArray(staffRes.body));

    // 8. Side-by-Side Branch Comparison Report
    const branchRes = await request('GET', '/analytics/reports/branch-comparison', null, adminToken);
    assert('Test 8: Side-by-Side Branch Performance Comparison', branchRes.status === 200 && Array.isArray(branchRes.body));

    // 9. Digital Library & Kiosk Reports
    const digRes = await request('GET', '/analytics/reports/digital-library', null, adminToken);
    assert('Test 9: DRM Digital Library & Kiosk Telemetry Reports', digRes.status === 200 && Array.isArray(digRes.body));

    // 10. Audit Trail Report
    const auditRes = await request('GET', '/analytics/reports/audit', null, adminToken);
    assert('Test 10: System Audit Trail Report', auditRes.status === 200 && Array.isArray(auditRes.body));

    // 11. Create & Fetch Saved Report Configuration
    const saveRes = await request('POST', '/analytics/saved', {
      name: `Executive Monthly Audit ${Date.now().toString().slice(-4)}`,
      description: 'Saved report config for monthly review',
      dataSource: 'circulation'
    }, adminToken);
    assert('Test 11: Create Custom Saved Report Configuration', saveRes.status === 201 && Boolean(saveRes.body?.id));

    // 12. Create & Fetch Scheduled Automated Report
    const schedRes = await request('POST', '/analytics/scheduled', {
      reportName: `Automated Weekly Summary ${Date.now().toString().slice(-4)}`,
      dataSource: 'circulation',
      frequency: 'weekly',
      recipients: 'admin@demo-library.com',
      format: 'csv'
    }, adminToken);
    assert('Test 12: Schedule Automated Recurring Report', schedRes.status === 201 && Boolean(schedRes.body?.id));

    // 13. Export CSV Endpoint
    const exportRes = await request('GET', '/analytics/export/csv', null, adminToken);
    assert('Test 13: Export Report CSV Endpoint', exportRes.status === 200 && typeof exportRes.body === 'string' && exportRes.body.includes('Title'));

    // 14. Strict Cross-Tenant Isolation Check
    const tenantBLogin = await request('POST', '/auth/login', { email: 'admin.standard@demo-library.com', password: 'Demo@12345' });
    const tenantBToken = tenantBLogin.body?.tokens?.accessToken || tenantBLogin.body?.token;

    const crossTenantRes = await request('GET', '/analytics/saved', null, tenantBToken);
    assert('Test 14: Strict Cross-Tenant Saved Reports Isolation', crossTenantRes.status === 200 && Array.isArray(crossTenantRes.body) && !crossTenantRes.body.some(r => r.id === saveRes.body?.id));

  } catch (err) {
    console.error('Test Suite Exception:', err);
  } finally {
    console.log(`\n======================================================`);
    console.log(`REPORTS & ANALYTICS TEST SUMMARY: PASS=${passCount} | FAIL=${failCount}`);
    console.log(`======================================================\n`);
    process.exit(failCount > 0 ? 1 : 0);
  }
}

runReportsSuite();
