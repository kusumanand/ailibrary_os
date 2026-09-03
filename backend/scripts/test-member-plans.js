// Comprehensive Member Role & 3-Tier Subscription Feature Test Suite
// Run with: node backend/scripts/test-member-plans.js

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

async function runMemberPlanSuite() {
  console.log('🧪 Starting Comprehensive Member Role & 3-Tier Test Suite...\n');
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

  // Ensure demo tenant tiers are set
  await pool.query("UPDATE tenants SET subscription_tier = 'standard' WHERE subdomain = 'demo-standard'");
  await pool.query("UPDATE tenants SET subscription_tier = 'basic' WHERE subdomain = 'demo-basic'");
  await pool.query("UPDATE tenants SET subscription_tier = 'premium' WHERE subdomain = 'demo-premium'");

  // 1. Authenticate Member Account
  console.log('📌 1. Authenticating Member Account');
  const loginRes = await request('POST', '/auth/login', { email: 'member@demo-library.com', password: 'Demo@12345' });
  assert(loginRes.status === 200, 'Member authenticated with 200 OK');
  assert(loginRes.body?.user?.role === 'member', 'Role mapped to member');
  const token = loginRes.body?.tokens?.accessToken;
  const tenantId = loginRes.body?.user?.tenant_id;

  const initialTierRes = await pool.query('SELECT subscription_tier FROM tenants WHERE id = $1', [tenantId]);
  const initialTier = initialTierRes.rows[0]?.subscription_tier || 'basic';

  try {
    // 2. Test Member Personal Portal Access
    console.log('\n📌 2. Testing Member Personal Portal Access (Dashboard, Catalog, History, Pass)');
    const dashRes = await request('GET', '/dashboard', null, token);
    assert(dashRes.status === 200 && dashRes.body?.role === 'member', 'Member loads personal dashboard (200 OK)');
    assert(dashRes.body?.member?.summary !== undefined, 'Dashboard contains personal borrowing & fine summary');

    const booksRes = await request('GET', '/books', null, token);
    assert(booksRes.status === 200, 'Member can search catalog books (200 OK)');

    const publicRes = await request('GET', '/public/books', null, null);
    assert(publicRes.status === 200, 'Guest/Member can access public catalog discovery (200 OK)');

    // 3. Test Restricted Admin Operations (Member blocked by RBAC)
    console.log('\n📌 3. Testing RBAC Security Guards (Member blocked from Admin & Staff APIs)');
    const bookCreateRes = await request('POST', '/books', { title: 'Illegal Book' }, token);
    assert(bookCreateRes.status === 403, 'Member blocked from creating books (403 Forbidden)');

    const memberListRes = await request('GET', '/members', null, token);
    assert(memberListRes.status === 403, 'Member blocked from viewing other members list (403 Forbidden)');

    const staffRes = await request('GET', '/staff', null, token);
    assert(staffRes.status === 403, 'Member blocked from staff management (403 Forbidden)');

    const platformRes = await request('GET', '/platform/tenants', null, token);
    assert(platformRes.status === 403, 'Member blocked from Super Admin endpoints (403 Forbidden)');

    // 4. Test Tier-Based Gating for Member
    console.log('\n📌 4. Testing Subscription Tier Feature Flags Gating for Member');
    
    // Set tenant to basic tier
    await pool.query("UPDATE tenants SET subscription_tier = 'basic' WHERE id = $1", [tenantId]);
    const aiBasicRes = await request('GET', '/ai-engine/recommendations', null, token);
    assert(aiBasicRes.status === 403 && aiBasicRes.body?.code === 'FEATURE_NOT_AVAILABLE', 'Basic Member blocked from AI Recommendations (FEATURE_NOT_AVAILABLE)');

    // Set tenant to standard tier
    await pool.query("UPDATE tenants SET subscription_tier = 'standard' WHERE id = $1", [tenantId]);
    const aiStandardRes = await request('GET', '/ai-engine/recommendations', null, token);
    assert(aiStandardRes.status === 403 && aiStandardRes.body?.code === 'FEATURE_NOT_AVAILABLE', 'Standard Member blocked from AI Recommendations (FEATURE_NOT_AVAILABLE)');

    // Set tenant to premium tier
    await pool.query("UPDATE tenants SET subscription_tier = 'premium' WHERE id = $1", [tenantId]);
    const aiPremiumRes = await request('GET', '/ai-engine/recommendations', null, token);
    assert(aiPremiumRes.status === 200, 'Premium Member granted access to AI Recommendations (200 OK)');
  } finally {
    // Restore initial tenant tiers
    await pool.query("UPDATE tenants SET subscription_tier = $1 WHERE id = $2", [initialTier, tenantId]);
    await pool.query("UPDATE tenants SET subscription_tier = 'standard' WHERE subdomain = 'demo-standard'");
    await pool.query("UPDATE tenants SET subscription_tier = 'basic' WHERE subdomain = 'demo-basic'");
    await pool.query("UPDATE tenants SET subscription_tier = 'premium' WHERE subdomain = 'demo-premium'");
  }

  console.log('\n──────────────────────────────────────────────────────');
  console.log(`📊 Member Test Suite Results: ${passed} PASSED, ${failed} FAILED.`);
  console.log('──────────────────────────────────────────────────────\n');

  if (failed > 0) process.exit(1);
}

runMemberPlanSuite().finally(() => pool.end());
