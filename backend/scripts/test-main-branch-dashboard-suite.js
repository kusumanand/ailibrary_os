/**
 * Test Suite: Main Branch Auto-Creation, Branch CRUD & Dashboard Loading
 * Validates:
 * 1. Automatic Main Branch provisioning on login for tenants without branches
 * 2. Idempotent reuse of existing Main Branch (no duplicate branches)
 * 3. Concurrent login/initialization safety
 * 4. Dashboard loading immediately after login with real DB data / clean empty states
 * 5. Branch creation end-to-end for authorized admin
 * 6. Multi-branch subscription tier gating (Basic cannot create extra branch; Standard/Premium can)
 * 7. Branch validation (missing fields, duplicate code, invalid manager)
 * 8. Tenant isolation & role authorization (cross-tenant rejection, non-admin rejection)
 * 9. Token refresh and session persistence
 */

const assert = require('assert');
const path = require('path');
const bcrypt = require('bcryptjs');
const pool = require('../db/pool');

const BASE_URL = process.env.API_URL || 'http://127.0.0.1:5000/api';

async function request(method, endpoint, body = null, token = null, headers = {}) {
  const reqHeaders = { 'Content-Type': 'application/json', ...headers };
  if (token) reqHeaders['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method,
    headers: reqHeaders,
    body: body ? JSON.stringify(body) : undefined
  });

  let data = null;
  try {
    data = await res.json();
  } catch (e) {
    data = null;
  }

  return { status: res.status, body: data };
}

let passed = 0;
let failed = 0;

function test(description, passedCondition, details = '') {
  if (passedCondition) {
    console.log(`  ✅ PASS: ${description}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${description} ${details ? `(${details})` : ''}`);
    failed++;
  }
}

async function run() {
  console.log('🏛️ RUNNING MAIN BRANCH AUTO-CREATION & DASHBOARD INTEGRATION SUITE\n');

  const stamp = Date.now();
  const passHash = await bcrypt.hash('TestAdmin@123', 10);

  // ----------------------------------------------------
  // TEST 1: Tenant with 0 branches logs in -> Main Branch auto-created
  // ----------------------------------------------------
  console.log('--- TEST GROUP 1: Auto-Creation & Recovery ---');
  const t1Res = await pool.query(
    `INSERT INTO tenants (name, subdomain, subscription_tier, is_active, max_branches, max_books)
     VALUES ($1, $2, 'basic', true, 1, 1000)
     RETURNING id`,
    [`Fresh Tenant ${stamp}`, `fresh${stamp}`]
  );
  const tenant1Id = t1Res.rows[0].id;
  const admin1Email = `admin.fresh.${stamp}@test.com`;

  await pool.query(
    `INSERT INTO users (tenant_id, email, password_hash, full_name, role, is_active)
     VALUES ($1, $2, $3, 'Fresh Admin', 'tenant_admin', true)`,
    [tenant1Id, admin1Email, passHash]
  );

  // Confirm 0 branches before login
  const preCheck = await pool.query('SELECT COUNT(*)::int AS cnt FROM branches WHERE tenant_id = $1', [tenant1Id]);
  test('Pre-condition: Fresh tenant starts with 0 branches', preCheck.rows[0].cnt === 0);

  // Login
  const login1 = await request('POST', '/auth/login', { email: admin1Email, password: 'TestAdmin@123' });
  test('Login succeeds for tenant without prior branches', login1.status === 200);
  const admin1Token = login1.body?.tokens?.accessToken;
  const admin1BranchId = login1.body?.user?.branch_id;
  test('User session returned populated Main Branch ID', Boolean(admin1BranchId));

  // Verify branch exists in DB
  const postCheck = await pool.query('SELECT id, name, code, is_active FROM branches WHERE tenant_id = $1', [tenant1Id]);
  test('Main Branch automatically persisted in DB', postCheck.rows.length === 1 && postCheck.rows[0].name === 'Main Branch' && postCheck.rows[0].code === 'MAIN');
  test('Returned branch ID matches database UUID', postCheck.rows[0].id === admin1BranchId);

  // ----------------------------------------------------
  // TEST 2: Existing Main Branch reuse (no duplicate on 2nd login)
  // ----------------------------------------------------
  console.log('\n--- TEST GROUP 2: Main Branch Reuse & Idempotency ---');
  const login1Repeat = await request('POST', '/auth/login', { email: admin1Email, password: 'TestAdmin@123' });
  test('Repeat login succeeds', login1Repeat.status === 200);
  test('Repeat login reuses existing Main Branch ID', login1Repeat.body?.user?.branch_id === admin1BranchId);

  const repeatCount = await pool.query('SELECT COUNT(*)::int AS cnt FROM branches WHERE tenant_id = $1', [tenant1Id]);
  test('No duplicate branches created on repeat login', repeatCount.rows[0].cnt === 1);

  // ----------------------------------------------------
  // TEST 3: Concurrent Login / Provisioning Safety
  // ----------------------------------------------------
  console.log('\n--- TEST GROUP 3: Concurrency Safety ---');
  const t2Res = await pool.query(
    `INSERT INTO tenants (name, subdomain, subscription_tier, is_active, max_branches, max_books)
     VALUES ($1, $2, 'basic', true, 1, 1000)
     RETURNING id`,
    [`Concurrent Tenant ${stamp}`, `conc${stamp}`]
  );
  const tenant2Id = t2Res.rows[0].id;
  const admin2Email = `admin.conc.${stamp}@test.com`;

  await pool.query(
    `INSERT INTO users (tenant_id, email, password_hash, full_name, role, is_active)
     VALUES ($1, $2, $3, 'Conc Admin', 'tenant_admin', true)`,
    [tenant2Id, admin2Email, passHash]
  );

  const concurrentLogins = await Promise.all([
    request('POST', '/auth/login', { email: admin2Email, password: 'TestAdmin@123' }),
    request('POST', '/auth/login', { email: admin2Email, password: 'TestAdmin@123' }),
    request('POST', '/auth/login', { email: admin2Email, password: 'TestAdmin@123' }),
    request('POST', '/auth/login', { email: admin2Email, password: 'TestAdmin@123' }),
    request('POST', '/auth/login', { email: admin2Email, password: 'TestAdmin@123' })
  ]);

  const allSucceeded = concurrentLogins.every(r => r.status === 200);
  test('All concurrent login requests succeed', allSucceeded);

  const concBranchIds = concurrentLogins.map(r => r.body?.user?.branch_id);
  const uniqueConcBranchIds = new Set(concBranchIds);
  test('All concurrent logins received the identical Main Branch ID', uniqueConcBranchIds.size === 1);

  const concDbBranches = await pool.query('SELECT COUNT(*)::int AS cnt FROM branches WHERE tenant_id = $1', [tenant2Id]);
  test('Exactly 1 Main Branch exists in DB despite concurrent requests', concDbBranches.rows[0].cnt === 1);

  // ----------------------------------------------------
  // TEST 4: Dashboard Loading with Empty Records
  // ----------------------------------------------------
  console.log('\n--- TEST GROUP 4: Dashboard Loading & Usability ---');
  const dashRes = await request('GET', '/dashboard?range=30d', null, admin1Token);
  test('GET /api/dashboard returns 200 OK for freshly initialized tenant', dashRes.status === 200);
  test('Dashboard reports totalBranches >= 1', dashRes.body?.totalBranches >= 1 || dashRes.body?.overview?.totalBranches >= 1);
  test('Dashboard handles 0 books gracefully without crashing', (dashRes.body?.totalBooks ?? dashRes.body?.overview?.totalBooks) === 0);
  test('Dashboard handles 0 members gracefully without crashing', (dashRes.body?.totalMembers ?? dashRes.body?.overview?.totalMembers) === 0);

  // ----------------------------------------------------
  // TEST 5: Branch Creation End-to-End
  // ----------------------------------------------------
  console.log('\n--- TEST GROUP 5: Branch Creation & Tier Rules ---');
  // 5a. Basic tier cannot create 2nd branch (exceeds single branch limit)
  const basicExtraBranch = await request('POST', '/branches', {
    name: 'Illegal Second Branch',
    code: 'SEC-BR'
  }, admin1Token);
  test('Basic tier prevented from creating 2nd branch (403)', basicExtraBranch.status === 403);

  // 5b. Standard tier creates additional branch successfully
  const t3Res = await pool.query(
    `INSERT INTO tenants (name, subdomain, subscription_tier, is_active, max_branches, max_books)
     VALUES ($1, $2, 'standard', true, 5, 5000)
     RETURNING id`,
    [`Standard Tenant ${stamp}`, `std${stamp}`]
  );
  const tenant3Id = t3Res.rows[0].id;
  const admin3Email = `admin.std.${stamp}@test.com`;

  await pool.query(
    `INSERT INTO users (tenant_id, email, password_hash, full_name, role, is_active)
     VALUES ($1, $2, $3, 'Std Admin', 'tenant_admin', true)`,
    [tenant3Id, admin3Email, passHash]
  );

  const login3 = await request('POST', '/auth/login', { email: admin3Email, password: 'TestAdmin@123' });
  const admin3Token = login3.body?.tokens?.accessToken;

  const validBranchCode = `BR-STD-${stamp.toString().slice(-4)}`;
  const createValidBranch = await request('POST', '/branches', {
    name: 'South Campus Library',
    code: validBranchCode,
    address: '500 South Campus Rd',
    city: 'Springfield',
    branchType: 'academic'
  }, admin3Token);

  test('Authorized Standard Admin creates new branch (201 Created)', createValidBranch.status === 201);
  const newBranchId = createValidBranch.body?.id;
  test('Created branch returns valid ID', Boolean(newBranchId));

  // 5c. Verify immediately visible in branch list
  const listRes = await request('GET', '/branches', null, admin3Token);
  test('Branch list contains created branch', listRes.status === 200 && Array.isArray(listRes.body) && listRes.body.some(b => b.id === newBranchId));

  // 5d. Duplicate branch code rejected
  const dupCodeRes = await request('POST', '/branches', {
    name: 'Duplicate South Branch',
    code: validBranchCode
  }, admin3Token);
  test('Duplicate branch code rejected with 409 Conflict', dupCodeRes.status === 409);

  // 5e. Missing name/code rejected
  const missingNameRes = await request('POST', '/branches', {
    name: '',
    code: ''
  }, admin3Token);
  test('Missing name/code rejected with 400 Bad Request', missingNameRes.status === 400);

  // ----------------------------------------------------
  // TEST 6: Tenant Isolation & Authorization
  // ----------------------------------------------------
  console.log('\n--- TEST GROUP 6: Tenant Isolation & Authorization ---');
  // Tenant 1 Admin tries to fetch Tenant 3 branch
  const crossTenantGet = await request('GET', `/branches/${newBranchId}`, null, admin1Token);
  test('Cross-tenant branch details blocked (403 or 404)', [403, 404].includes(crossTenantGet.status));

  // Tenant 1 Admin tries to send Tenant 3's branch header
  const crossTenantHeaderRes = await request('GET', '/dashboard', null, admin1Token, {
    'X-Branch-Id': newBranchId
  });
  test('Cross-tenant branch header rejected with 403 FORBIDDEN_BRANCH_ACCESS', crossTenantHeaderRes.status === 403 && crossTenantHeaderRes.body?.code === 'FORBIDDEN_BRANCH_ACCESS');

  // Non-admin user tries to create branch
  const memberEmail = `member.std.${stamp}@test.com`;
  await pool.query(
    `INSERT INTO users (tenant_id, email, password_hash, full_name, role, is_active)
     VALUES ($1, $2, $3, 'Std Member', 'member', true)`,
    [tenant3Id, memberEmail, passHash]
  );
  const memberLogin = await request('POST', '/auth/login', { email: memberEmail, password: 'TestAdmin@123' });
  const memberToken = memberLogin.body?.tokens?.accessToken;

  const memberCreate = await request('POST', '/branches', {
    name: 'Member Attempted Branch',
    code: 'MEMBER-BR'
  }, memberToken);
  test('Unauthorized role (member) blocked from creating branch (403)', memberCreate.status === 403);

  // ----------------------------------------------------
  // TEST 7: Token Refresh and Session Continuity
  // ----------------------------------------------------
  console.log('\n--- TEST GROUP 7: Session Continuity & Token Refresh ---');
  const refreshToken = login1.body?.tokens?.refreshToken;
  const refreshRes = await request('POST', '/auth/refresh-token', { refreshToken });
  test('Refresh token returns new tokens and preserves session', refreshRes.status === 200 && Boolean(refreshRes.body?.tokens?.accessToken));
  test('Refreshed session retains Main Branch ID', refreshRes.body?.user?.branch_id === admin1BranchId);

  // Final Summary
  console.log('\n====================================================');
  console.log(`TOTAL: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log('====================================================\n');

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

run()
  .catch((err) => {
    console.error('Unhandled suite error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
