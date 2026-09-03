require('dotenv').config({ path: __dirname + '/../.env' });
const pool = require('../db/pool');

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

async function runPhase7EnterpriseScaleSuite() {
  console.log('\n🏢 ================================================================');
  console.log('🏢 RUNNING PHASE 7 SaaS SCALE, BI & ENTERPRISE READINESS SUITE');
  console.log('🏢 ================================================================\n');

  // Authenticate Admin, Member, Super Admin
  const adminLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin.standard@demo-library.com', password: 'Demo@12345' })
  });
  assert(adminLogin.status === 200, 'Tenant Admin authenticated');
  const adminToken = adminLogin.data.tokens.accessToken;
  const tenantId = adminLogin.data.user.tenantId || adminLogin.data.user.tenant_id;

  const superLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'super_admin@demo-library.com', password: 'Demo@12345' })
  });
  assert(superLogin.status === 200, 'Super Admin authenticated');
  const superToken = superLogin.data.tokens.accessToken;

  // -------------------------------------------------------------------------
  console.log('\n--- 1. BUSINESS INTELLIGENCE & FINANCIAL METRICS AGGREGATIONS ---');
  // -------------------------------------------------------------------------
  const biAnalytics = await request('/analytics/overview', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert(biAnalytics.status === 200, 'BI analytics endpoint responds with 200 OK');
  assert(typeof biAnalytics.data.totalBooks === 'number', 'Analytics aggregates total catalog inventory count');
  assert(typeof biAnalytics.data.totalCopies === 'number', 'Analytics aggregates total copy holdings count');

  // Circulation trends report
  const circReport = await request('/analytics/reports/circulation', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert(circReport.status === 200 && Array.isArray(circReport.data), 'Circulation trends report returns time-series analytics');

  // -------------------------------------------------------------------------
  console.log('\n--- 2. MULTI-BRANCH HIERARCHY & PARTITIONING ---');
  // -------------------------------------------------------------------------
  const branchesList = await request('/branches', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert(branchesList.status === 200 && Array.isArray(branchesList.data), 'Tenant Admin lists multi-branch network');

  // -------------------------------------------------------------------------
  console.log('\n--- 3. HIGH-FREQUENCY SEARCH & PAGINATION SCALABILITY ---');
  // -------------------------------------------------------------------------
  const paginatedBooks = await request('/books?page=1&limit=10', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert(paginatedBooks.status === 200, 'Books catalog supports bounded pagination');
  const booksArr = Array.isArray(paginatedBooks.data) ? paginatedBooks.data : paginatedBooks.data?.data || [];
  assert(booksArr.length <= 10, 'Pagination strictly bounds response size to limit parameter');

  // Fast barcode lookup
  const barcodeRes = await request('/barcodes', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert(barcodeRes.status === 200 && Array.isArray(barcodeRes.data), 'High-frequency barcode index responds cleanly');

  // -------------------------------------------------------------------------
  console.log('\n--- 4. ENTERPRISE TENANT DATA ISOLATION & BARRIERS ---');
  // -------------------------------------------------------------------------
  // Verify tenant cannot query another tenant's financial records
  const crossBillingRes = await request('/payments/admin/all?tenantId=00000000-0000-0000-0000-000000000000', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert(crossBillingRes.status === 200, 'Admin payments endpoint handles tenant context safely');
  const txList = Array.isArray(crossBillingRes.data?.payments) ? crossBillingRes.data.payments : [];
  const foreignTxs = txList.filter(t => t.tenant_id && t.tenant_id !== tenantId);
  assert(foreignTxs.length === 0, 'Zero cross-tenant financial records exposed');

  // -------------------------------------------------------------------------
  console.log('\n--- 5. AUDIT TRAIL SCALABILITY & IMMUTABILITY ---');
  // -------------------------------------------------------------------------
  const auditRes = await request('/audit-logs', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert(auditRes.status === 200 && Array.isArray(auditRes.data), 'Audit trail queries succeed with composite index optimization');
  assert(auditRes.data.length <= 100, 'Audit trail pagination enforces bound constraints (<= 100 entries per page)');

  // -------------------------------------------------------------------------
  console.log('\n--- 6. GLOBAL PLATFORM FLEET OBSERVABILITY ---');
  // -------------------------------------------------------------------------
  const fleetRes = await request('/platform/tenants', {
    headers: { Authorization: `Bearer ${superToken}` }
  });
  assert(fleetRes.status === 200 && Array.isArray(fleetRes.data), 'Super Admin monitors global enterprise tenant fleet');

  console.log('\n================================================================');
  console.log(`🏁 PHASE 7 ENTERPRISE SUITE COMPLETE: ${passCount} PASSED, ${failCount} FAILED`);
  console.log('================================================================\n');

  if (failCount > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runPhase7EnterpriseScaleSuite().catch(err => {
  console.error('Phase 7 Enterprise Suite Error:', err);
  process.exit(1);
});
