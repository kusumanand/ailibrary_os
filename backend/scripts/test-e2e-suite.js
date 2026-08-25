// Comprehensive End-to-End Multi-Tenant Isolation & Authentication Test Suite
// Run with: node backend/scripts/test-e2e-suite.js

require('dotenv').config({ path: __dirname + '/../.env' });
const http = require('http');
const pool = require('../db/pool');

const API_BASE = 'http://localhost:5000/api';

function post(path, payload, token) {
  return new Promise((resolve, reject) => {
    const dataStr = JSON.stringify(payload || {});
    const headers = {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(dataStr)
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const req = http.request(`${API_BASE}${path}`, { method: 'POST', headers }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => resolve({ status: res.statusCode, body: data ? JSON.parse(data) : null }));
    });
    req.on('error', reject);
    req.write(dataStr);
    req.end();
  });
}

function get(path, token) {
  return new Promise((resolve, reject) => {
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    http.get(`${API_BASE}${path}`, { headers }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => resolve({ status: res.statusCode, body: data ? JSON.parse(data) : null }));
    }).on('error', reject);
  });
}

async function runE2ESuite() {
  console.log('🚀 Starting Comprehensive Multi-Tenant & Demo Authentication Test Suite...\n');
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

  // 1. Authenticate Demo Accounts
  console.log('📌 1. Testing Predefined Demo Account Authentication & Role Mapping');
  const demoLogins = [
    { label: 'Super Admin', email: 'super_admin@demo-library.com', expectedRole: 'super_admin', expectedSubdomain: 'platform' },
    { label: 'Basic Admin', email: 'admin.basic@demo-library.com', expectedRole: 'tenant_admin', expectedTier: 'basic' },
    { label: 'Standard Admin', email: 'admin.standard@demo-library.com', expectedRole: 'tenant_admin', expectedTier: 'standard' },
    { label: 'Premium Admin', email: 'admin.premium@demo-library.com', expectedRole: 'tenant_admin', expectedTier: 'premium' },
    { label: 'Librarian', email: 'librarian@demo-library.com', expectedRole: 'librarian' },
    { label: 'Assistant Librarian', email: 'assistant@demo-library.com', expectedRole: 'assistant_librarian' },
    { label: 'Member', email: 'member@demo-library.com', expectedRole: 'member' }
  ];

  const tokens = {};

  for (const item of demoLogins) {
    const res = await post('/auth/login', { email: item.email, password: 'Demo@12345' });
    assert(res.status === 200, `${item.label} authenticated with 200 OK`);
    assert(res.body?.user?.role === item.expectedRole, `${item.label} assigned role "${item.expectedRole}"`);
    if (item.expectedTier) {
      assert(res.body?.user?.subscription_tier === item.expectedTier, `${item.label} has tier "${item.expectedTier}"`);
    }
    if (res.body?.tokens?.accessToken) {
      tokens[item.label] = res.body.tokens;
    }
  }

  // Guest Unauthenticated Public Access Test
  console.log('\n📌 2. Testing Guest Public Discovery (Unauthenticated)');
  const guestBooks = await get('/public/books');
  assert(guestBooks.status === 200, 'Guest user accesses public catalog without authentication (200 OK)');
  const guestProtected = await get('/books'); // Protected endpoint without token
  assert(guestProtected.status === 401, 'Guest user blocked from protected catalog API without token (401 Unauthorized)');

  // 3. Refresh Token Rotation
  console.log('\n📌 3. Testing Refresh Token Exchange & Rotation');
  if (tokens['Standard Admin']?.refreshToken) {
    const refreshRes = await post('/auth/refresh', { refreshToken: tokens['Standard Admin'].refreshToken });
    assert(refreshRes.status === 200, 'Refresh token exchanged successfully (200 OK)');
    assert(!!refreshRes.body?.tokens?.accessToken, 'New Access Token received');
  }

  // 4. Multi-Tenant Data Isolation
  console.log('\n📌 4. Testing Strict Multi-Tenant Data Isolation');
  const basicToken = tokens['Basic Admin']?.accessToken;
  const standardToken = tokens['Standard Admin']?.accessToken;

  if (basicToken && standardToken) {
    const basicBooks = await get('/books', basicToken);
    const standardBooks = await get('/books', standardToken);

    assert(basicBooks.status === 200, 'Basic Admin retrieved tenant books');
    assert(standardBooks.status === 200, 'Standard Admin retrieved tenant books');

    // Attempt cross-tenant access tamper
    if (standardBooks.body?.length > 0) {
      const targetId = standardBooks.body[0].id;
      const tamperRes = await get(`/books/${targetId}`, basicToken);
      assert(tamperRes.status === 404 || tamperRes.status === 403, 'Cross-tenant resource access blocked by backend (404/403)');
    }
  }

  // 5. Role & Subscription Enforcement
  console.log('\n📌 5. Testing Subscription Plan & Role Feature Restriction Guards');
  const erpBasicRes = await get('/erp/purchase-orders', basicToken);
  assert(erpBasicRes.status === 403 && erpBasicRes.body?.code === 'FEATURE_NOT_AVAILABLE', 'Basic Tenant Admin blocked from ERP with FEATURE_NOT_AVAILABLE');

  const erpStandardRes = await get('/erp/purchase-orders', standardToken);
  assert(erpStandardRes.status === 200, 'Standard Tenant Admin granted access to ERP (200 OK)');

  const assistantToken = tokens['Assistant Librarian']?.accessToken;
  if (assistantToken) {
    const staffManageRes = await get('/staff', assistantToken);
    assert(staffManageRes.status === 403 && staffManageRes.body?.code === 'FORBIDDEN', 'Assistant Librarian blocked from Staff Management with FORBIDDEN');
  }

  console.log('\n──────────────────────────────────────────────────────');
  console.log(`📊 E2E Test Results: ${passed} PASSED, ${failed} FAILED.`);
  console.log('──────────────────────────────────────────────────────\n');

  if (failed > 0) process.exit(1);
}

runE2ESuite().finally(() => pool.end());
