const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const pool = require('../db/pool');
const bcrypt = require('bcryptjs');

const BASE_URL = 'http://localhost:5000/api';

async function run() {
  console.log('======================================================================');
  console.log('=== LIBRARICORE MULTI-BRANCH: ALL BRANCHES AGGREGATION TEST SUITE ===');
  console.log('======================================================================\n');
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
    const tenantRes = await pool.query(`SELECT id, name, subdomain FROM tenants WHERE is_active = true ORDER BY name ASC LIMIT 1`);
    if (tenantRes.rows.length === 0) {
      throw new Error('No active tenant found for testing');
    }
    const tenant = tenantRes.rows[0];
    console.log(`Testing Tenant: ${tenant.name} (${tenant.id})`);

    // Ensure at least two active branches exist
    let branchRows = (await pool.query(`SELECT id, name, code FROM branches WHERE tenant_id = $1 AND is_active = true ORDER BY name ASC`, [tenant.id])).rows;
    if (branchRows.length < 2) {
      await pool.query(
        `INSERT INTO branches (tenant_id, name, code, is_active) VALUES ($1, 'Main Central Branch', 'MCB-01', true)`,
        [tenant.id]
      );
      await pool.query(
        `INSERT INTO branches (tenant_id, name, code, is_active) VALUES ($1, 'City Campus Branch', 'CCB-02', true)`,
        [tenant.id]
      );
      branchRows = (await pool.query(`SELECT id, name, code FROM branches WHERE tenant_id = $1 AND is_active = true ORDER BY name ASC`, [tenant.id])).rows;
    }
    const branchA = branchRows[0];
    const branchB = branchRows[1];
    console.log(`Branch A: ${branchA.name} [${branchA.code}] (${branchA.id})`);
    console.log(`Branch B: ${branchB.name} [${branchB.code}] (${branchB.id})\n`);

    // 2. Setup users: Tenant Admin & Librarian
    const password = 'Demo@12345';
    const hashed = await bcrypt.hash(password, 10);

    let adminUser = (await pool.query(`SELECT id, email FROM users WHERE tenant_id = $1 AND role = 'tenant_admin' LIMIT 1`, [tenant.id])).rows[0];
    if (!adminUser) {
      const uRes = await pool.query(
        `INSERT INTO users (tenant_id, email, password_hash, full_name, role, is_active) VALUES ($1, 'admin.test@library.org', $2, 'Admin Tester', 'tenant_admin', true) RETURNING id, email`,
        [tenant.id, hashed]
      );
      adminUser = uRes.rows[0];
    } else {
      await pool.query(`UPDATE users SET password_hash = $1, is_active = true WHERE id = $2`, [hashed, adminUser.id]);
    }

    let libUser = (await pool.query(`SELECT id, email, branch_id FROM users WHERE tenant_id = $1 AND role = 'librarian' LIMIT 1`, [tenant.id])).rows[0];
    if (!libUser) {
      const uRes = await pool.query(
        `INSERT INTO users (tenant_id, branch_id, email, password_hash, full_name, role, is_active) VALUES ($1, $2, 'librarian.branchA@library.org', $3, 'Librarian Branch A', 'librarian', true) RETURNING id, email, branch_id`,
        [tenant.id, branchA.id, hashed]
      );
      libUser = uRes.rows[0];
    } else {
      await pool.query(`UPDATE users SET branch_id = $1, password_hash = $2, is_active = true WHERE id = $3`, [branchA.id, hashed, libUser.id]);
    }

    // Authenticate Admin
    const adminLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: adminUser.email, password })
    });
    const adminLoginData = await adminLoginRes.json();
    const adminToken = adminLoginData.tokens?.accessToken;
    assert(!!adminToken, 'Tenant Admin successfully authenticated');

    // Authenticate Librarian
    const libLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: libUser.email, password })
    });
    const libLoginData = await libLoginRes.json();
    const libToken = libLoginData.tokens?.accessToken;
    assert(!!libToken, 'Librarian successfully authenticated');

    // -------------------------------------------------------------
    // TEST SECTION 1: MEMBERS AGGREGATION & SEARCH
    // -------------------------------------------------------------
    console.log('\n--- SECTION 1: Members Aggregation & Cross-Branch Verification ---');
    // Ensure distinct members exist in Branch A and Branch B
    const memARes = (await pool.query(`SELECT COUNT(*) FROM users WHERE tenant_id = $1 AND role = 'member' AND branch_id = $2`, [tenant.id, branchA.id])).rows[0];
    const countMemA = parseInt(memARes.count, 10);
    if (countMemA === 0) {
      await pool.query(
        `INSERT INTO users (tenant_id, branch_id, email, password_hash, full_name, role, is_active)
         VALUES ($1, $2, 'mem.branchA@test.org', $3, 'Member Alpha', 'member', true)
         ON CONFLICT (tenant_id, email) DO UPDATE SET branch_id = $2, role = 'member', is_active = true`,
        [tenant.id, branchA.id, hashed]
      );
    }

    const memBRes = (await pool.query(`SELECT COUNT(*) FROM users WHERE tenant_id = $1 AND role = 'member' AND branch_id = $2`, [tenant.id, branchB.id])).rows[0];
    const countMemB = parseInt(memBRes.count, 10);
    if (countMemB === 0) {
      await pool.query(
        `INSERT INTO users (tenant_id, branch_id, email, password_hash, full_name, role, is_active)
         VALUES ($1, $2, 'mem.branchB@test.org', $3, 'Member Beta', 'member', true)
         ON CONFLICT (tenant_id, email) DO UPDATE SET branch_id = $2, role = 'member', is_active = true`,
        [tenant.id, branchB.id, hashed]
      );
    }

    const totalTenantMembersDb = parseInt((await pool.query(`SELECT COUNT(*) FROM users WHERE tenant_id = $1 AND role = 'member'`, [tenant.id])).rows[0].count, 10);

    // Query Members in All Branches context (no X-Branch-Id header)
    const membersAllRes = await fetch(`${BASE_URL}/members`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const membersAll = await membersAllRes.json();
    const membersAllList = Array.isArray(membersAll.data) ? membersAll.data : (Array.isArray(membersAll) ? membersAll : []);
    assert(membersAllList.length === totalTenantMembersDb, `All Branches returns total combined members (${membersAllList.length} members == DB ${totalTenantMembersDb})`);

    // Verify Members in Branch A context
    const membersBranchARes = await fetch(`${BASE_URL}/members?branchId=${branchA.id}`, {
      headers: { Authorization: `Bearer ${adminToken}`, 'X-Branch-Id': branchA.id }
    });
    const membersA = await membersBranchARes.json();
    const membersAList = Array.isArray(membersA.data) ? membersA.data : (Array.isArray(membersA) ? membersA : []);
    assert(membersAList.every(m => m.branchId === branchA.id), `Branch A context strictly filters members to Branch A (${membersAList.length} members)`);

    // -------------------------------------------------------------
    // TEST SECTION 2: STAFF DIRECTORY AGGREGATION
    // -------------------------------------------------------------
    console.log('\n--- SECTION 2: Staff Directory Aggregation ---');
    const totalTenantStaffDb = parseInt((await pool.query(`SELECT COUNT(*) FROM users WHERE tenant_id = $1 AND role IN ('tenant_admin', 'librarian', 'assistant_librarian')`, [tenant.id])).rows[0].count, 10);
    
    // Query Staff in All Branches context
    const staffAllRes = await fetch(`${BASE_URL}/staff`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const staffAll = await staffAllRes.json();
    const staffAllList = Array.isArray(staffAll.data) ? staffAll.data : (Array.isArray(staffAll) ? staffAll : []);
    assert(staffAllList.length === totalTenantStaffDb, `All Branches returns all tenant staff (${staffAllList.length} staff members == DB ${totalTenantStaffDb})`);

    // -------------------------------------------------------------
    // TEST SECTION 3: BOOK MASTER & PHYSICAL COPIES AGGREGATION
    // -------------------------------------------------------------
    console.log('\n--- SECTION 3: Book Master vs Physical Copies Semantics ---');
    // Create a shared test master book with 1 copy in Branch A and 2 copies in Branch B
    const isbnTest = `978-0-${Math.floor(100000000 + Math.random() * 900000000)}`;
    const bookRes = await pool.query(
      `INSERT INTO books (tenant_id, isbn, title, author, category, is_active)
       VALUES ($1, $2, 'Atomic Habits Test MultiBranch', 'James Clear', 'Self-Help', true)
       RETURNING id, title`,
      [tenant.id, isbnTest]
    );
    const testBookId = bookRes.rows[0].id;

    // Add Copy in Branch A
    const bcA = `BAR-A-${Math.floor(100000 + Math.random() * 900000)}`;
    await pool.query(
      `INSERT INTO book_copies (tenant_id, book_id, branch_id, barcode, copy_number, status, condition)
       VALUES ($1, $2, $3, $4, 1, 'available', 'new')`,
      [tenant.id, testBookId, branchA.id, bcA]
    );

    // Add 2 Copies in Branch B
    const bcB1 = `BAR-B1-${Math.floor(100000 + Math.random() * 900000)}`;
    const bcB2 = `BAR-B2-${Math.floor(100000 + Math.random() * 900000)}`;
    await pool.query(
      `INSERT INTO book_copies (tenant_id, book_id, branch_id, barcode, copy_number, status, condition)
       VALUES ($1, $2, $3, $4, 2, 'available', 'new'), ($1, $2, $3, $5, 3, 'available', 'new')`,
      [tenant.id, testBookId, branchB.id, bcB1, bcB2]
    );

    // Query Book Catalog in All Branches
    const catAllRes = await fetch(`${BASE_URL}/books?search=${encodeURIComponent('Atomic Habits Test MultiBranch')}`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const catAll = await catAllRes.json();
    const catAllList = Array.isArray(catAll.data) ? catAll.data : (Array.isArray(catAll) ? catAll : []);
    const matchingBook = catAllList.find(b => b.id === testBookId);

    assert(Boolean(matchingBook), 'Book Master item returned once in search result');
    assert(matchingBook?.totalCopies >= 3, `Book Master has combined totalCopies (${matchingBook?.totalCopies}) across branches`);
    assert(matchingBook?.copies?.length >= 3, `Book Master includes physical copies from both Branch A and Branch B`);
    const copyBranchIds = new Set(matchingBook?.copies?.map(c => c.branchId));
    assert(copyBranchIds.has(branchA.id) && copyBranchIds.has(branchB.id), 'Physical copies preserve their respective branch affiliations');

    // -------------------------------------------------------------
    // TEST SECTION 4: DASHBOARD TELEMETRY AGGREGATION
    // -------------------------------------------------------------
    console.log('\n--- SECTION 4: Dashboard KPI Combined Aggregation ---');
    const dashAllRes = await fetch(`${BASE_URL}/dashboard?range=30d`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const dashAll = await dashAllRes.json();
    const totalCopiesDb = parseInt((await pool.query(`SELECT COUNT(*) FROM book_copies WHERE tenant_id = $1`, [tenant.id])).rows[0].count, 10);
    const totalBooksDb = parseInt((await pool.query(`SELECT COUNT(*) FROM books WHERE tenant_id = $1 AND is_active = true`, [tenant.id])).rows[0].count, 10);

    assert(dashAll.totalMembers === totalTenantMembersDb, `Dashboard All Branches totalMembers (${dashAll.totalMembers}) matches tenant DB (${totalTenantMembersDb})`);
    assert(dashAll.totalBooks === totalBooksDb, `Dashboard All Branches totalBooks (${dashAll.totalBooks}) matches Book Master count (${totalBooksDb})`);
    assert(dashAll.totalCopies === totalCopiesDb, `Dashboard All Branches totalCopies (${dashAll.totalCopies}) matches physical copy count (${totalCopiesDb})`);
    assert(dashAll.branches && dashAll.branches.length >= 2, `Dashboard includes branch performance breakdown with all active branches`);

    // -------------------------------------------------------------
    // TEST SECTION 5: CIRCULATION & CROSS-BRANCH LOANS
    // -------------------------------------------------------------
    console.log('\n--- SECTION 5: Circulation Cross-Branch Tracking ---');
    const circAllRes = await fetch(`${BASE_URL}/circulation`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const circAll = await circAllRes.json();
    const totalCircDb = parseInt((await pool.query(`SELECT COUNT(*) FROM circulation_records WHERE tenant_id = $1`, [tenant.id])).rows[0].count, 10);
    assert(Array.isArray(circAll) && circAll.length === totalCircDb, `Circulation in All Branches displays all tenant loans (${circAll.length} == DB ${totalCircDb})`);

    // -------------------------------------------------------------
    // TEST SECTION 6: SHELVES ACROSS ALL BRANCHES
    // -------------------------------------------------------------
    console.log('\n--- SECTION 6: Inventory & Shelves Across All Branches ---');
    const shelvesAllRes = await fetch(`${BASE_URL}/shelves`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const shelvesAll = await shelvesAllRes.json();
    const totalShelvesDb = parseInt((await pool.query(`SELECT COUNT(*) FROM shelves WHERE tenant_id = $1`, [tenant.id])).rows[0].count, 10);
    assert(Array.isArray(shelvesAll) && shelvesAll.length === totalShelvesDb, `Shelves in All Branches displays all shelves (${shelvesAll.length} == DB ${totalShelvesDb})`);
    if (shelvesAll.length > 0) {
      assert(shelvesAll[0].branchName !== undefined, 'Shelf records include assigned branch name');
    }

    // -------------------------------------------------------------
    // TEST SECTION 7: TRANSFERS ACROSS BRANCHES
    // -------------------------------------------------------------
    console.log('\n--- SECTION 7: Cross-Branch Inventory Transfers ---');
    const trfAllRes = await fetch(`${BASE_URL}/branches/transfers`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const trfAll = await trfAllRes.json();
    const totalTrfDb = parseInt((await pool.query(`SELECT COUNT(*) FROM book_transfers WHERE tenant_id = $1`, [tenant.id])).rows[0].count, 10);
    assert(Array.isArray(trfAll) && trfAll.length === totalTrfDb, `Transfers in All Branches displays all transfer pipeline items (${trfAll.length} == DB ${totalTrfDb})`);

    // -------------------------------------------------------------
    // TEST SECTION 8: ANALYTICS & REPORTS BREAKDOWN
    // -------------------------------------------------------------
    console.log('\n--- SECTION 8: Reporting & Analytics Branch Breakdown ---');
    const branchCompRes = await fetch(`${BASE_URL}/analytics/reports/branch-comparison`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const branchComp = await branchCompRes.json();
    assert(Array.isArray(branchComp) && branchComp.length >= 2, `Branch comparison report provides side-by-side performance metrics for all branches (${branchComp.length} branches)`);

    // -------------------------------------------------------------
    // TEST SECTION 9: STRICT ROLE LOCKDOWN FOR LIBRARIANS
    // -------------------------------------------------------------
    console.log('\n--- SECTION 9: Strict RBAC Branch Lockdown for Librarians ---');
    // Librarian cannot query Branch B
    const libBadBranchRes = await fetch(`${BASE_URL}/dashboard`, {
      headers: { Authorization: `Bearer ${libToken}`, 'X-Branch-Id': branchB.id }
    });
    assert(libBadBranchRes.status === 403, 'Librarian attempting to access unauthorized branch is REJECTED with 403 Forbidden');

    // Librarian passing 'all' is automatically locked down to their assigned Branch A
    const libAllAttemptRes = await fetch(`${BASE_URL}/dashboard`, {
      headers: { Authorization: `Bearer ${libToken}`, 'X-Branch-Id': 'all' }
    });
    assert(libAllAttemptRes.status === 200, 'Librarian request executes safely locked to assigned branch');
    const libDash = await libAllAttemptRes.json();
    const branchACopiesDb = parseInt((await pool.query(`SELECT COUNT(*) FROM book_copies WHERE tenant_id = $1 AND branch_id = $2`, [tenant.id, branchA.id])).rows[0].count, 10);
    assert(libDash.totalCopies === branchACopiesDb, `Librarian dashboard reflects only assigned branch copies (${libDash.totalCopies} == DB ${branchACopiesDb})`);

    // -------------------------------------------------------------
    // TEST SECTION 10: CONTEXT SWITCHING INTEGRITY (A -> B -> ALL -> A -> ALL)
    // -------------------------------------------------------------
    console.log('\n--- SECTION 10: Context Switching Integrity Sequence ---');
    // Step 1: Branch A
    const s1 = await (await fetch(`${BASE_URL}/dashboard`, { headers: { Authorization: `Bearer ${adminToken}`, 'X-Branch-Id': branchA.id } })).json();
    // Step 2: Branch B
    const s2 = await (await fetch(`${BASE_URL}/dashboard`, { headers: { Authorization: `Bearer ${adminToken}`, 'X-Branch-Id': branchB.id } })).json();
    // Step 3: All Branches
    const s3 = await (await fetch(`${BASE_URL}/dashboard`, { headers: { Authorization: `Bearer ${adminToken}` } })).json();
    // Step 4: Branch A again
    const s4 = await (await fetch(`${BASE_URL}/dashboard`, { headers: { Authorization: `Bearer ${adminToken}`, 'X-Branch-Id': branchA.id } })).json();
    // Step 5: All Branches again
    const s5 = await (await fetch(`${BASE_URL}/dashboard`, { headers: { Authorization: `Bearer ${adminToken}` } })).json();

    assert(s1.totalCopies === branchACopiesDb, 'Step 1 (Branch A): Accurately scoped');
    assert(s3.totalCopies === totalCopiesDb, 'Step 3 (All Branches): Accurately aggregated');
    assert(s4.totalCopies === s1.totalCopies, 'Step 4 (Branch A): Consistent scoped state');
    assert(s5.totalCopies === s3.totalCopies, 'Step 5 (All Branches): Consistent aggregated state');

    console.log('\n======================================================================');
    console.log(`=== SUITE EXECUTION COMPLETE: ${passed} PASSED, ${failed} FAILED ===`);
    console.log('======================================================================\n');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Fatal suite execution error:', err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

run();
