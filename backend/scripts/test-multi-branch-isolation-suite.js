const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const pool = require('../db/pool');
const bcrypt = require('bcryptjs');

const BASE_URL = 'http://localhost:5000/api';

async function run() {
  console.log('=== MULTI-BRANCH DATA SWITCHING & ACCESS CONTROL VERIFICATION SUITE ===\n');
  let passed = 0;
  let failed = 0;

  function assert(cond, msg) {
    if (cond) {
      console.log(`  [PASS] ${msg}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${msg}`);
      failed++;
    }
  }

  try {
    // 1. Setup / identify test tenant and two distinct branches
    const tenantRes = await pool.query(`SELECT id, name FROM tenants WHERE is_active = true ORDER BY name ASC LIMIT 1`);
    if (tenantRes.rows.length === 0) {
      throw new Error('No active tenant found for testing');
    }
    const tenant = tenantRes.rows[0];
    console.log(`Testing with Tenant: ${tenant.name} (${tenant.id})`);

    // Ensure at least two branches exist for this tenant
    let branchRows = (await pool.query(`SELECT id, name FROM branches WHERE tenant_id = $1 ORDER BY name ASC`, [tenant.id])).rows;
    if (branchRows.length < 2) {
      await pool.query(
        `INSERT INTO branches (tenant_id, name, code, is_active) VALUES ($1, 'Main Central Branch', 'MCB-01', true)`,
        [tenant.id]
      );
      await pool.query(
        `INSERT INTO branches (tenant_id, name, code, is_active) VALUES ($1, 'North Satellite Branch', 'NSB-02', true)`,
        [tenant.id]
      );
      branchRows = (await pool.query(`SELECT id, name FROM branches WHERE tenant_id = $1 ORDER BY name ASC`, [tenant.id])).rows;
    }
    const branchA = branchRows[0];
    const branchB = branchRows[1];
    console.log(`Branch A: ${branchA.name} (${branchA.id})`);
    console.log(`Branch B: ${branchB.name} (${branchB.id})\n`);

    // 2. Test Tenant Admin Login
    console.log('--- TEST 1: Tenant Admin Branch Flexibility ---');
    let adminUser = (await pool.query(`SELECT id, email FROM users WHERE tenant_id = $1 AND role = 'tenant_admin' LIMIT 1`, [tenant.id])).rows[0];
    const adminPassword = 'Demo@12345';
    const hashed = await bcrypt.hash(adminPassword, 10);

    if (!adminUser) {
      const uRes = await pool.query(
        `INSERT INTO users (tenant_id, email, password_hash, full_name, role, is_active) VALUES ($1, 'tenant_admin_test@library.org', $2, 'Tenant Admin Tester', 'tenant_admin', true) RETURNING id, email`,
        [tenant.id, hashed]
      );
      adminUser = uRes.rows[0];
    } else {
      await pool.query(`UPDATE users SET password_hash = $1, is_active = true WHERE id = $2`, [hashed, adminUser.id]);
    }

    const adminLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: adminUser.email, password: adminPassword })
    });
    const adminLoginData = await adminLoginRes.json();
    console.log('adminLoginData:', adminLoginData);
    const adminToken = adminLoginData.tokens?.accessToken;
    assert(!!adminToken, 'Tenant Admin successfully logged in and received accessToken');

    // Tenant Admin lists branches -> should see all branches
    const adminBranchesRes = await fetch(`${BASE_URL}/branches`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const adminBranches = await adminBranchesRes.json();
    assert(Array.isArray(adminBranches) && adminBranches.length >= 2, `Tenant Admin sees all tenant branches (${adminBranches.length} branches)`);

    // Tenant Admin queries dashboard with Branch A header
    const dashBranchA = await fetch(`${BASE_URL}/dashboard`, {
      headers: { Authorization: `Bearer ${adminToken}`, 'X-Branch-Id': branchA.id }
    });
    assert(dashBranchA.status === 200, 'Tenant Admin can query Dashboard scoped to Branch A');

    // Tenant Admin queries dashboard with Branch B header
    const dashBranchB = await fetch(`${BASE_URL}/dashboard`, {
      headers: { Authorization: `Bearer ${adminToken}`, 'X-Branch-Id': branchB.id }
    });
    assert(dashBranchB.status === 200, 'Tenant Admin can query Dashboard scoped to Branch B');

    // 3. Test Librarian Role Access Lockdown
    console.log('\n--- TEST 2: Librarian Branch Access Control & Lockdown ---');
    let libUser = (await pool.query(`SELECT id, email, branch_id FROM users WHERE tenant_id = $1 AND role = 'librarian' LIMIT 1`, [tenant.id])).rows[0];
    if (!libUser) {
      const uRes = await pool.query(
        `INSERT INTO users (tenant_id, branch_id, email, password_hash, full_name, role, is_active) VALUES ($1, $2, 'librarian_test@library.org', $3, 'Librarian Tester', 'librarian', true) RETURNING id, email, branch_id`,
        [tenant.id, branchA.id, hashed]
      );
      libUser = uRes.rows[0];
    } else {
      await pool.query(`UPDATE users SET password_hash = $1, branch_id = $2, is_active = true WHERE id = $3`, [hashed, branchA.id, libUser.id]);
      libUser.branch_id = branchA.id;
    }

    const libLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: libUser.email, password: adminPassword })
    });
    const libLoginData = await libLoginRes.json();
    const libToken = libLoginData.tokens?.accessToken;
    assert(!!libToken, 'Librarian logged in successfully');
    assert(libLoginData.user?.branch_id === branchA.id, `Librarian user payload contains assigned branch_id (${libLoginData.user?.branch_id})`);

    // Librarian listing branches -> should ONLY see assigned branch
    const libBranchesRes = await fetch(`${BASE_URL}/branches`, {
      headers: { Authorization: `Bearer ${libToken}` }
    });
    const libBranches = await libBranchesRes.json();
    assert(Array.isArray(libBranches) && libBranches.length === 1 && libBranches[0].id === branchA.id, `Librarian branch listing is strictly locked to assigned branch (${branchA.name})`);

    // Librarian accessing own branch A -> 200 OK
    const libOwnBranchRes = await fetch(`${BASE_URL}/dashboard`, {
      headers: { Authorization: `Bearer ${libToken}`, 'X-Branch-Id': branchA.id }
    });
    assert(libOwnBranchRes.status === 200, 'Librarian query with assigned Branch A header returns 200 OK');

    // Librarian attempting to access unauthorized branch B -> 403 FORBIDDEN
    const libForbiddenRes = await fetch(`${BASE_URL}/dashboard`, {
      headers: { Authorization: `Bearer ${libToken}`, 'X-Branch-Id': branchB.id }
    });
    const libForbiddenData = await libForbiddenRes.json();
    assert(
      libForbiddenRes.status === 403 && libForbiddenData.code === 'FORBIDDEN_BRANCH_ACCESS',
      'Librarian query with unauthorized Branch B header is REJECTED with 403 Forbidden (FORBIDDEN_BRANCH_ACCESS)'
    );

    // 4. Test Assistant Librarian Role Access Lockdown
    console.log('\n--- TEST 3: Assistant Librarian Branch Access Control & Lockdown ---');
    let astUser = (await pool.query(`SELECT id, email, branch_id FROM users WHERE tenant_id = $1 AND role = 'assistant_librarian' LIMIT 1`, [tenant.id])).rows[0];
    if (!astUser) {
      const uRes = await pool.query(
        `INSERT INTO users (tenant_id, branch_id, email, password_hash, full_name, role, is_active) VALUES ($1, $2, 'assistant_test@library.org', $3, 'Assistant Tester', 'assistant_librarian', true) RETURNING id, email, branch_id`,
        [tenant.id, branchB.id, hashed]
      );
      astUser = uRes.rows[0];
    } else {
      await pool.query(`UPDATE users SET password_hash = $1, branch_id = $2, is_active = true WHERE id = $3`, [hashed, branchB.id, astUser.id]);
      astUser.branch_id = branchB.id;
    }

    const astLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: astUser.email, password: adminPassword })
    });
    const astLoginData = await astLoginRes.json();
    const astToken = astLoginData.tokens?.accessToken;
    assert(!!astToken, 'Assistant Librarian logged in successfully');
    assert(astLoginData.user?.branch_id === branchB.id, `Assistant Librarian user payload contains assigned branch_id (${branchB.id})`);

    // Assistant listing branches -> only assigned branch B
    const astBranchesRes = await fetch(`${BASE_URL}/branches`, {
      headers: { Authorization: `Bearer ${astToken}` }
    });
    const astBranches = await astBranchesRes.json();
    assert(Array.isArray(astBranches) && astBranches.length === 1 && astBranches[0].id === branchB.id, `Assistant Librarian branch listing is locked to assigned Branch B`);

    // Assistant attempting to spoof Branch A -> 403 Forbidden
    const astForbiddenRes = await fetch(`${BASE_URL}/dashboard`, {
      headers: { Authorization: `Bearer ${astToken}`, 'X-Branch-Id': branchA.id }
    });
    const astForbiddenData = await astForbiddenRes.json();
    assert(
      astForbiddenRes.status === 403 && astForbiddenData.code === 'FORBIDDEN_BRANCH_ACCESS',
      'Assistant Librarian query with unauthorized Branch A header is REJECTED with 403 Forbidden (FORBIDDEN_BRANCH_ACCESS)'
    );

    // 5. Test Record Creation Defaulting & Scoping
    console.log('\n--- TEST 4: Automatic Branch Defaulting on Record Creation ---');
    // Register member without explicit branchId while X-Branch-Id is set to Branch B
    const memberEmail = `scoped_member_${Date.now()}@test.com`;
    const memberRes = await fetch(`${BASE_URL}/members`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
        'X-Branch-Id': branchB.id
      },
      body: JSON.stringify({
        fullName: 'Branch B Resident Member',
        email: memberEmail,
        phone: '+1 555 9922'
      })
    });
    const memberData = await memberRes.json();
    const memberId = memberData.id || memberData.user?.id;
    const dbMember = (await pool.query(`SELECT branch_id FROM users WHERE id = $1`, [memberId])).rows[0];
    assert(dbMember && dbMember.branch_id === branchB.id, `New member registration automatically defaults branch_id to active branch context (${branchB.id})`);

    // Clean up created test member
    if (memberId) {
      await pool.query(`DELETE FROM users WHERE id = $1`, [memberId]);
    }

    console.log('\n===============================================================');
    console.log(`RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('===============================================================');
    process.exit(failed > 0 ? 1 : 0);

  } catch (err) {
    console.error('Test Execution Error:', err);
    process.exit(1);
  }
}

run();
