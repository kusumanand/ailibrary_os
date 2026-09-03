// Super Admin Edit Subscription Plans & Feature Tiers Automated Test Suite
// Run with: node backend/scripts/test-superadmin-edit-plans.js

require('dotenv').config({ path: __dirname + '/../.env' });
const http = require('http');
const pool = require('../db/pool');

const API_BASE = 'http://127.0.0.1:5000/api';

function request(method, path, payload, token) {
  return new Promise((resolve, reject) => {
    const dataStr = payload ? JSON.stringify(payload) : '';
    const headers = {
      'Content-Type': 'application/json'
    };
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

async function runSuperAdminEditPlansTest() {
  console.log('🧪 Starting Super Admin Edit Plans & Feature Tiers Test Suite...\n');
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

  try {
    // 1. Authenticate Super Admin Account
    console.log('📌 1. Authenticating Super Admin Account');
    const adminLoginRes = await request('POST', '/auth/login', { email: 'super_admin@demo-library.com', password: 'Demo@12345' });
    assert(adminLoginRes.status === 200, 'Super Admin authenticated with 200 OK');
    const superToken = adminLoginRes.body?.tokens?.accessToken;
    assert(!!superToken, 'Super Admin access token received');

    // 2. Fetch Subscription Plans
    console.log('\n📌 2. Fetching Subscription Plans & Feature Flags');
    const getPlansRes = await request('GET', '/platform/plans', null, superToken);
    if (getPlansRes.status !== 200) console.log('DEBUG getPlansRes:', getPlansRes.status, getPlansRes.body);
    assert(getPlansRes.status === 200, 'Fetched subscription plans list (200 OK)');
    assert(Array.isArray(getPlansRes.body) && getPlansRes.body.length >= 3, 'Received at least 3 default plan tiers (basic, standard, premium)');

    const standardPlan = getPlansRes.body.find(p => p.id === 'standard');
    assert(!!standardPlan, 'Standard plan tier exists in list');

    // 3. Edit Standard Plan Tier
    console.log('\n📌 3. Updating Standard Plan Tier Details & Feature Flags');
    const updatedName = 'Standard Tier Enterprise Pro';
    const updatedPrice = 169.99;
    const updatedMaxBranches = 8;
    const updatedDescription = 'Updated multi-branch library OS tier with extra capacity';

    const editRes = await request('PUT', '/platform/plans/standard', {
      name: updatedName,
      price: updatedPrice,
      maxBranches: updatedMaxBranches,
      billingPeriod: 'monthly',
      description: updatedDescription,
      isActive: true,
      featureFlags: {
        ERP: true,
        DIGITAL_LIBRARY: true,
        AI_ENGINE: true
      }
    }, superToken);

    assert(editRes.status === 200, 'Super Admin updated standard plan (200 OK)');
    assert(editRes.body?.name === updatedName, 'Plan name updated to new value');
    assert(parseFloat(editRes.body?.price) === updatedPrice, 'Plan price updated to $169.99');
    assert(parseInt(editRes.body?.maxBranches, 10) === updatedMaxBranches, 'Max branches updated to 8');
    assert(editRes.body?.featureFlags?.AI_ENGINE === true, 'AI_ENGINE feature flag enabled on standard tier');

    // 4. Verify PostgreSQL Database State
    console.log('\n📌 4. Verifying PostgreSQL Database Persistence');
    const dbCheckRes = await pool.query('SELECT name, price, max_branches FROM subscription_plans WHERE id = $1', ['standard']);
    assert(dbCheckRes.rows.length === 1, 'Standard plan record exists in PostgreSQL database');
    assert(parseFloat(dbCheckRes.rows[0].price) === updatedPrice, 'Database price matches updated $169.99 price');
    assert(parseInt(dbCheckRes.rows[0].max_branches, 10) === updatedMaxBranches, 'Database max_branches matches updated limit 8');

    // 5. Test Backend Validation Guards
    console.log('\n📌 5. Testing Input Validation Guards');
    const emptyNameRes = await request('PUT', '/platform/plans/standard', {
      name: '   ',
      price: 100,
      maxBranches: 5
    }, superToken);
    assert(emptyNameRes.status === 400, 'Empty plan name rejected with 400 Bad Request');

    const invalidPriceRes = await request('PUT', '/platform/plans/standard', {
      name: 'Standard Tier',
      price: -50,
      maxBranches: 5
    }, superToken);
    assert(invalidPriceRes.status === 400, 'Negative price rejected with 400 Bad Request');

    // 6. Test Super Admin Authorization Guard
    console.log('\n📌 6. Testing Authorization Security Guards');
    const memberLoginRes = await request('POST', '/auth/login', { email: 'member.basic@demo-library.com', password: 'Demo@12345' });
    const memberToken = memberLoginRes.body?.tokens?.accessToken;

    const unauthorizedEditRes = await request('PUT', '/platform/plans/standard', {
      name: 'Hacked Plan',
      price: 0,
      maxBranches: 999
    }, memberToken);
    assert(unauthorizedEditRes.status === 403, 'Non-Super Admin user blocked from editing plans (403 Forbidden)');

  } catch (err) {
    console.error('Test execution error:', err);
    failed++;
  } finally {
    console.log('\n──────────────────────────────────────────────────────');
    console.log(`📊 Super Admin Edit Plans Test Results: ${passed} PASSED, ${failed} FAILED.`);
    console.log('──────────────────────────────────────────────────────\n');
    process.exit(failed > 0 ? 1 : 0);
  }
}

runSuperAdminEditPlansTest();
