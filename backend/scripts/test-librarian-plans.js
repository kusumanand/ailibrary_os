// Comprehensive Librarian Role & 3-Tier Subscription Feature Test Suite
// Run with: node backend/scripts/test-librarian-plans.js

require('dotenv').config({ path: __dirname + '/../.env' });
const http = require('http');
const pool = require('../db/pool');

const API_BASE = 'http://127.0.0.1:5000/api';

function request(method, path, payload, token) {
  return new Promise((resolve, reject) => {
    const dataStr = payload ? JSON.stringify(payload) : '';
    const headers = { 'Content-Type': 'application/json' };
    if (dataStr) headers['Content-Length'] = Buffer.byteLength(dataStr);
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const req = http.request(`${API_BASE}${path}`, { method, headers }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => resolve({ status: res.statusCode, body: data ? JSON.parse(data) : null }));
    });
    req.on('error', reject);
    if (dataStr) req.write(dataStr);
    req.end();
  });
}

async function runLibrarianPlanSuite() {
  console.log('🧪 Starting Comprehensive Librarian Role & 3-Tier Subscription Test Suite...\n');
  let passed = 0;
  let failed = 0;

  function assert(cond, msg) {
    if (cond) {
      console.log(`  ✅ PASS: ${msg}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${msg}`);
      failed++;
    }
  }

  // First ensure standard admin tenant has tier 'standard'
  await pool.query("UPDATE tenants SET subscription_tier = 'standard' WHERE subdomain = 'demo-standard'");
  await pool.query("UPDATE tenants SET subscription_tier = 'basic' WHERE subdomain = 'demo-basic'");
  await pool.query("UPDATE tenants SET subscription_tier = 'premium' WHERE subdomain = 'demo-premium'");

  // 1. Login as Librarian
  console.log('📌 1. Authenticating Librarian Account');
  const loginRes = await request('POST', '/auth/login', { email: 'librarian@demo-library.com', password: 'Demo@12345' });
  assert(loginRes.status === 200, 'Librarian authenticated with 200 OK');
  const token = loginRes.body?.tokens?.accessToken;
  const tenantId = loginRes.body?.user?.tenant_id;

  const initialTierRes = await pool.query('SELECT subscription_tier FROM tenants WHERE id = $1', [tenantId]);
  const initialTier = initialTierRes.rows[0]?.subscription_tier || 'basic';

  try {
    // 2. Test Core Operational Privileges (Allowed across all plans)
    console.log('\n📌 2. Testing Librarian Operational Access (Books, Members, Circulation, Reports)');
    const booksRes = await request('GET', '/books', null, token);
    assert(booksRes.status === 200, 'Librarian can view book catalog (200 OK)');

    const membersRes = await request('GET', '/members', null, token);
    assert(membersRes.status === 200, 'Librarian can view member directory (200 OK)');

    const circRes = await request('GET', '/circulation', null, token);
    assert(circRes.status === 200, 'Librarian can view active circulation (200 OK)');

    // 3. Test Restricted Admin Operations (Librarian should be blocked by RBAC)
    console.log('\n📌 3. Testing RBAC Security Guards (Librarian blocked from Admin endpoints)');
    const staffDeleteRes = await request('DELETE', '/staff/some-staff-id', null, token);
    assert(staffDeleteRes.status === 403, 'Librarian blocked from deleting staff (403 Forbidden)');

    const platformRes = await request('GET', '/platform/tenants', null, token);
    assert(platformRes.status === 403, 'Librarian blocked from Super Admin endpoints (403 Forbidden)');

    // 4. Test Tier-Based Gating for Librarian
    console.log('\n📌 4. Testing Subscription Tier Feature Flags Gating for Librarian');
    
    // Set tenant to basic tier
    await pool.query("UPDATE tenants SET subscription_tier = 'basic' WHERE id = $1", [tenantId]);
    const erpBasicRes = await request('GET', '/erp/vendors', null, token);
    assert(erpBasicRes.status === 403 && erpBasicRes.body?.code === 'FEATURE_NOT_AVAILABLE', 'Basic Librarian blocked from ERP Vendors (FEATURE_NOT_AVAILABLE)');

    const aiBasicRes = await request('GET', '/ai-engine/summary', null, token);
    assert(aiBasicRes.status === 403 && aiBasicRes.body?.code === 'FEATURE_NOT_AVAILABLE', 'Basic Librarian blocked from AI Engine (FEATURE_NOT_AVAILABLE)');

    // Set tenant to standard tier
    await pool.query("UPDATE tenants SET subscription_tier = 'standard' WHERE id = $1", [tenantId]);
    const erpStandardRes = await request('GET', '/erp/vendors', null, token);
    assert(erpStandardRes.status === 200, 'Standard Librarian granted access to ERP Vendors (200 OK)');

    const aiStandardRes = await request('GET', '/ai-engine/summary', null, token);
    assert(aiStandardRes.status === 403 && aiStandardRes.body?.code === 'FEATURE_NOT_AVAILABLE', 'Standard Librarian blocked from AI Engine (FEATURE_NOT_AVAILABLE)');

    // Set tenant to premium tier
    await pool.query("UPDATE tenants SET subscription_tier = 'premium' WHERE id = $1", [tenantId]);
    const aiPremiumRes = await request('GET', '/ai-engine/summary', null, token);
    assert(aiPremiumRes.status === 200, 'Premium Librarian granted access to AI Engine (200 OK)');
  } finally {
    // Restore initial tier
    await pool.query("UPDATE tenants SET subscription_tier = $1 WHERE id = $2", [initialTier, tenantId]);
    await pool.query("UPDATE tenants SET subscription_tier = 'standard' WHERE subdomain = 'demo-standard'");
    await pool.query("UPDATE tenants SET subscription_tier = 'basic' WHERE subdomain = 'demo-basic'");
    await pool.query("UPDATE tenants SET subscription_tier = 'premium' WHERE subdomain = 'demo-premium'");
  }

  console.log('\n──────────────────────────────────────────────────────');
  console.log(`📊 Librarian Test Suite Results: ${passed} PASSED, ${failed} FAILED.`);
  console.log('──────────────────────────────────────────────────────\n');

  if (failed > 0) process.exit(1);
}

runLibrarianPlanSuite().finally(() => pool.end());
