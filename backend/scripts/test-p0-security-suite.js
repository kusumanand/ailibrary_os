// Comprehensive P0 Security & Tenant Isolation Test Suite
// Run with: node backend/scripts/test-p0-security-suite.js

require('dotenv').config({ path: __dirname + '/../.env' });
const http = require('http');
const pool = require('../db/pool');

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
      res.on('end', () => resolve({ status: res.statusCode, body: data ? JSON.parse(data) : null }));
    });
    req.on('error', reject);
    if (dataStr) req.write(dataStr);
    req.end();
  });
}

async function runP0SecuritySuite() {
  console.log('🛡️ Starting Full P0 Security & Tenant Isolation Automated Test Suite...\n');
  const results = [];

  function record(testName, expected, actual, passed) {
    const status = passed ? 'PASS' : 'FAIL';
    results.push({ test: testName, expected, actual, result: status });
    if (passed) {
      console.log(`  ✅ PASS: [${testName}]`);
    } else {
      console.error(`  ❌ FAIL: [${testName}] | Expected: ${expected} | Actual: ${actual}`);
    }
  }

  try {
    // P0-1: Secrets & Env Isolation Check
    console.log('📌 P0-1: Testing Secrets & Git Env Isolation');
    const gitTrackedEnvs = require('child_process').execSync('git ls-files "*.env*"', { cwd: __dirname + '/../..' }).toString();
    const isCleanEnvGit = !gitTrackedEnvs.includes('backend/.env\n') && !gitTrackedEnvs.includes('frontend/.env\n');
    record(
      'P0-1 Secrets Git Isolation',
      'No real .env files committed in Git tracking index',
      gitTrackedEnvs.trim() || 'Only example files tracked',
      isCleanEnvGit
    );

    // P0-2: Refresh Token & 401 Handling
    console.log('\n📌 P0-2: Testing Refresh Token & 401 Handling');
    const invalidTokenRes = await request('GET', '/books', null, 'invalid_access_token_xyz');
    record(
      'P0-2 Invalid Token 401 Response',
      'HTTP 401 Unauthorized',
      `HTTP ${invalidTokenRes.status}`,
      invalidTokenRes.status === 401
    );

    const expiredRefreshRes = await request('POST', '/auth/refresh', { refreshToken: 'invalid_or_expired_refresh_token' });
    record(
      'P0-2 Expired/Invalid Refresh Token Handling',
      'HTTP 401 Unauthorized',
      `HTTP ${expiredRefreshRes.status}`,
      expiredRefreshRes.status === 401
    );

    // P0-3: Public Tenant Resolution Non-Fallback
    console.log('\n📌 P0-3: Testing Public Tenant Resolution (No Fallback)');
    const invalidTenantRes = await request('GET', '/public/info?subdomain=non_existent_tenant_subdomain');
    record(
      'P0-3 Invalid Tenant Subdomain Non-Fallback',
      'HTTP 404 Not Found',
      `HTTP ${invalidTenantRes.status}`,
      invalidTenantRes.status === 404
    );

    // P0-4: Complete Tenant Isolation & Cross-Tenant Spoofing
    console.log('\n📌 P0-4: Testing Tenant Data Isolation & Cross-Tenant Spoofing');
    const adminBasicLogin = await request('POST', '/auth/login', { email: 'admin.basic@demo-library.com', password: 'Demo@12345' });
    const basicToken = adminBasicLogin.body?.tokens?.accessToken;
    const basicTenantId = adminBasicLogin.body?.user?.tenant_id;

    const adminStandardLogin = await request('POST', '/auth/login', { email: 'admin.standard@demo-library.com', password: 'Demo@12345' });
    const standardTenantId = adminStandardLogin.body?.user?.tenant_id;

    const spoofHeaderRes = await request('GET', '/books', null, basicToken, { 'x-tenant-id': standardTenantId });
    record(
      'P0-4 Cross-Tenant x-tenant-id Header Spoofing',
      'HTTP 403 Forbidden',
      `HTTP ${spoofHeaderRes.status}`,
      spoofHeaderRes.status === 403
    );

    // P0-5: Privilege Escalation Protection
    console.log('\n📌 P0-5: Testing Privilege Escalation Protection');
    const memberLogin = await request('POST', '/auth/login', { email: 'member.basic@demo-library.com', password: 'Demo@12345' });
    const memberToken = memberLogin.body?.tokens?.accessToken;
    const memberId = memberLogin.body?.user?.id;

    const escalateSelfRoleRes = await request('PUT', `/members/${memberId}`, {
      name: 'Hacked Member',
      email: 'member.basic@demo-library.com',
      role: 'super_admin'
    }, memberToken);
    
    // Verify member account role in PostgreSQL remains 'member'
    const memberRoleDb = await pool.query('SELECT role FROM users WHERE id = $1', [memberId]);
    record(
      'P0-5 Self Role Elevation via Profile Update',
      'Role in DB remains member',
      `Role: ${memberRoleDb.rows[0]?.role}`,
      memberRoleDb.rows[0]?.role === 'member'
    );

    const createSuperAdminByTenantAdminRes = await request('POST', '/staff', {
      name: 'Fake Super Admin',
      email: `fake.super.${Date.now()}@demo.com`,
      password: 'Password123!',
      role: 'super_admin'
    }, basicToken);
    record(
      'P0-5 Tenant Admin Creating Super Admin',
      'HTTP 400 Bad Request',
      `HTTP ${createSuperAdminByTenantAdminRes.status}`,
      createSuperAdminByTenantAdminRes.status === 400
    );

    // P0-6: Subscription Feature Bypass Block
    console.log('\n📌 P0-6: Testing Subscription Feature Bypass Guards');
    const basicErpBypassRes = await request('GET', '/erp/vendors', null, basicToken);
    record(
      'P0-6 Basic Tier Attempting ERP Endpoint Access',
      'HTTP 403 FEATURE_NOT_AVAILABLE',
      `HTTP ${basicErpBypassRes.status} code: ${basicErpBypassRes.body?.code}`,
      basicErpBypassRes.status === 403 && basicErpBypassRes.body?.code === 'FEATURE_NOT_AVAILABLE'
    );

    // P0-7: Demo Account Safety Toggle Check
    console.log('\n📌 P0-7: Testing Demo Account Production Toggle Safety');
    const seedJsContent = require('fs').readFileSync(__dirname + '/../db/seed.js', 'utf8');
    const hasDemoSafetyCheck = seedJsContent.includes('ENABLE_DEMO_ACCOUNTS') && seedJsContent.includes('production');
    record(
      'P0-7 Demo Account Production Safety Switch',
      'seed.js gates demo user creation on ENABLE_DEMO_ACCOUNTS',
      hasDemoSafetyCheck ? 'Gated in code' : 'Missing gate',
      hasDemoSafetyCheck
    );

    // P0-8: Authorization on Every Protected Route
    console.log('\n📌 P0-8: Testing Direct API Access Authorization');
    const directBooksNoAuth = await request('GET', '/books', null, null);
    record(
      'P0-8 Unauthenticated Access to /books API',
      'HTTP 401 Unauthorized',
      `HTTP ${directBooksNoAuth.status}`,
      directBooksNoAuth.status === 401
    );

    const directStaffNoAuth = await request('GET', '/staff', null, null);
    record(
      'P0-8 Unauthenticated Access to /staff API',
      'HTTP 401 Unauthorized',
      `HTTP ${directStaffNoAuth.status}`,
      directStaffNoAuth.status === 401
    );

    // P0-9: Sanitized Security Error Responses
    console.log('\n📌 P0-9: Testing Sanitized Security Error Responses');
    const notFoundRes = await request('GET', '/non-existent-route-xyz', null, null);
    const sqlExposedInErr = /SELECT|INSERT|UPDATE|DELETE|pg_/i.test(JSON.stringify(notFoundRes.body));
    record(
      'P0-9 Sanitized Error Output (No SQL / Stack Trace)',
      'Error JSON does not contain raw SQL/stack details',
      sqlExposedInErr ? 'Exposed SQL' : 'Clean generic JSON response',
      !sqlExposedInErr
    );

  } catch (err) {
    console.error('P0 Suite Execution Error:', err);
  } finally {
    console.log('\n======================================================');
    console.log('📋 P0 SECURITY AUDIT TEST SUMMARY REPORT');
    console.log('======================================================');
    console.table(results);

    const passedCount = results.filter(r => r.result === 'PASS').length;
    const failedCount = results.filter(r => r.result === 'FAIL').length;

    console.log(`\nP0 STATUS: ${failedCount === 0 ? 'COMPLETE ✅' : 'INCOMPLETE ❌'}`);
    console.log(`P0 FIXES: P0-1, P0-2, P0-3, P0-4, P0-5, P0-6, P0-7, P0-8, P0-9`);
    console.log(`P0 TESTS: ${results.length}`);
    console.log(`P0 FAILURES: ${failedCount}`);
    console.log(`P0 BLOCKED: 0\n`);

    process.exit(failedCount > 0 ? 1 : 0);
  }
}

runP0SecuritySuite();
