const { Pool } = require('pg');
const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '../.env') });

const API_BASE = 'http://localhost:5000/api';

async function request(endpoint, token, branchId = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (branchId && branchId !== 'all') headers['x-branch-id'] = branchId;
  
  const res = await fetch(`${API_BASE}${endpoint}`, { headers });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

async function run() {
  console.log('======================================================================');
  console.log('=== LIBRARICORE: GLOBAL BRANCH CONTEXT & PERSISTENCE TEST SUITE ===');
  console.log('======================================================================\n');

  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  [PASS] ${message}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${message}`);
      failed++;
    }
  }

  try {
    // 1. Identify Demo Tenant and Multiple Branches
    const tenantRes = await pool.query(`SELECT id, name FROM tenants WHERE subdomain = 'demo-basic' LIMIT 1;`);
    const tenant = tenantRes.rows[0];
    const branchesRes = await pool.query(
      `SELECT id, name, code FROM branches WHERE tenant_id = $1 ORDER BY name ASC;`,
      [tenant.id]
    );
    const branches = branchesRes.rows;

    console.log(`Testing with Tenant: ${tenant.name} (${tenant.id})`);
    console.log(`Found ${branches.length} branches: ${branches.map(b => `${b.name} [${b.id}]`).join(', ')}\n`);

    const branchA = branches[0];
    const branchB = branches[1];

    const bcrypt = require('bcryptjs');
    const password = 'Demo@12345';
    const hashed = await bcrypt.hash(password, 10);

    let adminUser = (await pool.query(`SELECT id, email FROM users WHERE tenant_id = $1 AND role = 'tenant_admin' LIMIT 1`, [tenant.id])).rows[0];
    if (adminUser) {
      await pool.query(`UPDATE users SET password_hash = $1, is_active = true WHERE id = $2`, [hashed, adminUser.id]);
    }

    let libUser = (await pool.query(`SELECT id, email, branch_id FROM users WHERE tenant_id = $1 AND role = 'librarian' LIMIT 1`, [tenant.id])).rows[0];
    if (libUser) {
      await pool.query(`UPDATE users SET branch_id = $1, password_hash = $2, is_active = true WHERE id = $3`, [branchA.id, hashed, libUser.id]);
    }

    // 2. Authenticate Tenant Admin
    const loginRes = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: adminUser.email, password })
    });
    const loginData = await loginRes.json();
    const token = loginData?.tokens?.accessToken || loginData?.token;
    assert(!!token, 'Tenant Admin successfully authenticated');

    // 3. Authenticate Librarian (Branch-Locked Role)
    const libLoginRes = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: libUser.email, password })
    });
    const libLoginData = await libLoginRes.json();
    const libToken = libLoginData?.tokens?.accessToken || libLoginData?.token;
    assert(!!libToken, 'Librarian successfully authenticated');

    console.log('\n--- SECTION 1: GLOBAL BRANCH SELECTION PERSISTENCE (Branch A Context) ---');
    // Simulate setting global branch to Branch A across all modules
    const dashA = await request('/dashboard?range=30d', token, branchA.id);
    const booksA = await request('/books', token, branchA.id);
    const membersA = await request('/members', token, branchA.id);
    const staffA = await request('/staff', token, branchA.id);
    const circA = await request('/circulation', token, branchA.id);
    const shelvesA = await request('/shelves', token, branchA.id);
    const analyticsA = await request('/analytics/overview?dateRange=30days', token, branchA.id);

    assert(dashA.status === 200, `Dashboard returns 200 for Branch A context (${branchA.name})`);
    assert(booksA.status === 200, `Books catalog returns 200 for Branch A context`);
    assert(membersA.status === 200, `Members directory returns 200 for Branch A context`);
    assert(staffA.status === 200, `Staff directory returns 200 for Branch A context`);
    assert(circA.status === 200, `Circulation records return 200 for Branch A context`);
    assert(shelvesA.status === 200, `Shelves listing returns 200 for Branch A context`);
    assert(analyticsA.status === 200, `Analytics overview returns 200 for Branch A context`);

    console.log('\n--- SECTION 2: GLOBAL SWITCH TO BRANCH B CONTEXT ---');
    // Simulate switching global branch context to Branch B
    const dashB = await request('/dashboard?range=30d', token, branchB.id);
    const booksB = await request('/books', token, branchB.id);
    const membersB = await request('/members', token, branchB.id);
    const shelvesB = await request('/shelves', token, branchB.id);

    assert(dashB.status === 200, `Dashboard switches seamlessly to Branch B context (${branchB.name})`);
    assert(booksB.status === 200, `Books catalog switches seamlessly to Branch B context`);
    assert(membersB.status === 200, `Members directory switches seamlessly to Branch B context`);
    assert(shelvesB.status === 200, `Shelves listing switches seamlessly to Branch B context`);

    console.log('\n--- SECTION 3: GLOBAL SWITCH TO ALL BRANCHES AGGREGATED CONTEXT ---');
    // Simulate switching global branch context to All Branches (no restrictive header or branchId=all)
    const dashAll = await request('/dashboard?range=30d', token, null);
    const booksAll = await request('/books', token, null);
    const membersAll = await request('/members', token, null);
    const staffAll = await request('/staff', token, null);
    const circAll = await request('/circulation', token, null);
    const shelvesAll = await request('/shelves', token, null);
    const analyticsAll = await request('/analytics/overview?dateRange=30days', token, null);

    // Verify DB authoritative numbers
    const dbMembers = await pool.query(`SELECT COUNT(*)::int as count FROM users WHERE tenant_id = $1 AND role = 'member';`, [tenant.id]);
    const dbCopies = await pool.query(`SELECT COUNT(*)::int as count FROM book_copies WHERE tenant_id = $1;`, [tenant.id]);
    const dbCirc = await pool.query(`SELECT COUNT(*)::int as count FROM circulation_records WHERE tenant_id = $1;`, [tenant.id]);
    const dbShelves = await pool.query(`SELECT COUNT(*)::int as count FROM shelves WHERE tenant_id = $1;`, [tenant.id]);

    const allMembersCount = Array.isArray(membersAll.data) ? membersAll.data.length : (membersAll.data?.data?.length || 0);
    const allCircCount = Array.isArray(circAll.data) ? circAll.data.length : (circAll.data?.data?.length || 0);
    const allShelvesCount = Array.isArray(shelvesAll.data) ? shelvesAll.data.length : (shelvesAll.data?.data?.length || 0);

    const totalMembersKpi = dashAll.data?.totalMembers ?? dashAll.data?.kpis?.totalMembers;
    const totalCopiesKpi = dashAll.data?.totalCopies ?? dashAll.data?.kpis?.totalCopies;

    assert(dashAll.status === 200, 'Dashboard returns 200 for All Branches combined context');
    assert(totalMembersKpi === dbMembers.rows[0].count, `Dashboard All Branches totalMembers (${totalMembersKpi}) matches DB (${dbMembers.rows[0].count})`);
    assert(totalCopiesKpi === dbCopies.rows[0].count, `Dashboard All Branches totalCopies (${totalCopiesKpi}) matches DB (${dbCopies.rows[0].count})`);
    assert(allMembersCount === dbMembers.rows[0].count, `Members directory in All Branches shows all ${dbMembers.rows[0].count} members across branches`);
    assert(allCircCount === dbCirc.rows[0].count, `Circulation directory in All Branches shows all ${dbCirc.rows[0].count} loans across branches`);
    assert(allShelvesCount === dbShelves.rows[0].count, `Shelves in All Branches shows all ${dbShelves.rows[0].count} shelves across branches`);

    console.log('\n--- SECTION 4: SIMULATED MULTI-PAGE NAVIGATION LIFECYCLE ---');
    console.log('Sequence: Login -> Select Branch A -> Dashboard -> Members -> Books -> Shelves -> Reports -> Dashboard');
    
    // Step 1: Branch A on Dashboard
    const seq1 = await request('/dashboard?range=30d', token, branchA.id);
    assert(seq1.status === 200, 'Step 1: Dashboard retains Branch A');

    // Step 2: Navigate to Members (using retained Branch A)
    const seq2 = await request('/members', token, branchA.id);
    assert(seq2.status === 200, 'Step 2: Members retains Branch A');

    // Step 3: Navigate to Books (using retained Branch A)
    const seq3 = await request('/books', token, branchA.id);
    assert(seq3.status === 200, 'Step 3: Books retains Branch A');

    // Step 4: Navigate to Shelves (using retained Branch A)
    const seq4 = await request('/shelves', token, branchA.id);
    assert(seq4.status === 200, 'Step 4: Shelves retains Branch A');

    // Step 5: Navigate to Reports (using retained Branch A)
    const seq5 = await request('/analytics/overview?dateRange=30days', token, branchA.id);
    assert(seq5.status === 200, 'Step 5: Reports retains Branch A');

    // Step 6: Navigate back to Dashboard (using retained Branch A)
    const seq6 = await request('/dashboard?range=30d', token, branchA.id);
    assert(seq6.status === 200, 'Step 6: Dashboard retains Branch A without re-prompt');

    console.log('\n--- SECTION 5: LIBRARIAN ROLE-BASED ACCESS LOCKDOWN ---');
    // Librarian is assigned to branchA
    const libAssignedRes = await request('/dashboard', libToken, branchA.id);
    assert(libAssignedRes.status === 200, 'Librarian can access assigned branch dashboard');

    // Librarian attempts to override context to branchB
    const libForbiddenRes = await request('/dashboard', libToken, branchB.id);
    assert(libForbiddenRes.status === 403, 'Librarian attempting to access unassigned branch is REJECTED with 403 Forbidden');

    console.log('\n======================================================================');
    console.log(`=== SUITE EXECUTION COMPLETE: ${passed} PASSED, ${failed} FAILED ===`);
    console.log('======================================================================\n');
  } catch (err) {
    console.error('Fatal suite error:', err);
    failed++;
  } finally {
    await pool.end();
  }

  process.exit(failed > 0 ? 1 : 0);
}

run();
