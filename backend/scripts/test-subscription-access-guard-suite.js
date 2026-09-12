const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const pool = require('../db/pool');
const tenantService = require('../modules/tenant/tenant.service');
const { SUBSCRIPTION_PLANS } = require('../config/plans');
const bcrypt = require('bcryptjs');

async function run() {
  console.log('========================================================================');
  console.log('=== LIBRARICORE: SUBSCRIPTION PLAN SWITCHING ACCESS GUARD TEST SUITE ===');
  console.log('========================================================================\n');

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
    // -------------------------------------------------------------
    // TEST 1: Canonical Plans & Limits Consistency Verification
    // -------------------------------------------------------------
    console.log('--- TEST 1: Canonical Plan Pricing & Limits Unchanged ---');
    assert(SUBSCRIPTION_PLANS.basic.monthlyPrice === 199, 'Basic price is ₹199/month');
    assert(SUBSCRIPTION_PLANS.standard.monthlyPrice === 299, 'Standard price is ₹299/month');
    assert(SUBSCRIPTION_PLANS.premium.monthlyPrice === 399, 'Premium price is ₹399/month');
    assert(SUBSCRIPTION_PLANS.premium.limits.books === 'Unlimited', 'Premium has Unlimited Book Inventory');
    assert(SUBSCRIPTION_PLANS.basic.maxBranches === 1, 'Basic max branches is 1');
    assert(SUBSCRIPTION_PLANS.standard.maxBranches === 5, 'Standard max branches is 5');
    assert(SUBSCRIPTION_PLANS.premium.maxBranches === 999, 'Premium max branches is 999');

    // -------------------------------------------------------------
    // TEST 2: Demo Tenant Admin Instant Direct Plan Switching
    // -------------------------------------------------------------
    console.log('\n--- TEST 2: Demo Tenant Admin Direct Plan Switching Allowed ---');
    const demoAdminRes = await pool.query(
      `SELECT u.id, u.tenant_id, u.email, u.role, t.subscription_tier, t.subdomain
       FROM users u
       JOIN tenants t ON t.id = u.tenant_id
       WHERE u.email = 'admin.standard@demo-library.com'
       LIMIT 1`
    );

    if (!demoAdminRes.rows.length) {
      console.error('Demo tenant admin not found in DB! Please seed DB.');
      process.exit(1);
    }

    const demoUser = demoAdminRes.rows[0];
    const demoTenantId = demoUser.tenant_id;

    // A: Switch Standard -> Premium
    const switchRes1 = await tenantService.switchSubscription(demoTenantId, demoUser, 'premium', '127.0.0.1');
    assert(!switchRes1.error && switchRes1.data?.tier === 'premium', 'Demo Admin: Standard -> Premium switch succeeded');

    // Verify DB
    const dbTier1 = (await pool.query('SELECT subscription_tier, max_branches FROM tenants WHERE id = $1', [demoTenantId])).rows[0];
    assert(dbTier1.subscription_tier === 'premium' && dbTier1.max_branches === 999, 'Demo Tenant tier persisted as Premium with 999 max branches');

    // B: Switch Premium -> Basic
    const switchRes2 = await tenantService.switchSubscription(demoTenantId, demoUser, 'basic', '127.0.0.1');
    assert(!switchRes2.error && switchRes2.data?.tier === 'basic', 'Demo Admin: Premium -> Basic switch succeeded');

    const dbTier2 = (await pool.query('SELECT subscription_tier, max_branches FROM tenants WHERE id = $1', [demoTenantId])).rows[0];
    assert(dbTier2.subscription_tier === 'basic' && dbTier2.max_branches === 1, 'Demo Tenant tier persisted as Basic with 1 max branch');

    // C: Switch Basic -> Standard
    const switchRes3 = await tenantService.switchSubscription(demoTenantId, demoUser, 'standard', '127.0.0.1');
    assert(!switchRes3.error && switchRes3.data?.tier === 'standard', 'Demo Admin: Basic -> Standard switch succeeded');

    const dbTier3 = (await pool.query('SELECT subscription_tier, max_branches FROM tenants WHERE id = $1', [demoTenantId])).rows[0];
    assert(dbTier3.subscription_tier === 'standard' && dbTier3.max_branches === 5, 'Demo Tenant tier persisted as Standard with 5 max branches');

    // -------------------------------------------------------------
    // TEST 3: Normal Real Customer Tenant Admin Direct Switch Blocked
    // -------------------------------------------------------------
    console.log('\n--- TEST 3: Normal Client Account Direct Plan Switch Blocked ---');
    const normalSub = `realclient${Date.now().toString().slice(-6)}`;
    const passHash = await bcrypt.hash('ClientPass@123', 10);

    const normalTenantRes = await pool.query(
      `INSERT INTO tenants (name, subdomain, subscription_tier, is_active, max_branches, max_books)
       VALUES ($1, $2, 'basic', true, 1, 5000)
       RETURNING id`,
      ['Acme Academy Library', normalSub]
    );
    const normalTenantId = normalTenantRes.rows[0].id;

    const normalUserRes = await pool.query(
      `INSERT INTO users (tenant_id, email, password_hash, full_name, role, is_active, account_status)
       VALUES ($1, $2, $3, 'Acme Admin', 'tenant_admin', true, 'ACTIVE')
       RETURNING id, tenant_id, email, role`,
      [normalTenantId, `admin@${normalSub}.com`, passHash]
    );
    const normalUser = normalUserRes.rows[0];

    // Attempt direct plan switch for normal client account
    const normalSwitchAttempt = await tenantService.switchSubscription(normalTenantId, normalUser, 'premium', '127.0.0.1');
    assert(
      normalSwitchAttempt.error && normalSwitchAttempt.status === 403 && normalSwitchAttempt.code === 'DEMO_FEATURE_RESTRICTED',
      'Normal Client Admin: Direct plan switch blocked with 403 DEMO_FEATURE_RESTRICTED'
    );

    // Verify DB remains on Basic
    const normalDbTier = (await pool.query('SELECT subscription_tier FROM tenants WHERE id = $1', [normalTenantId])).rows[0];
    assert(normalDbTier.subscription_tier === 'basic', 'Normal Client Tenant subscription remained unchanged on Basic');

    // -------------------------------------------------------------
    // TEST 4: Other Roles (Librarian, Assistant, Member, Guest) Blocked
    // -------------------------------------------------------------
    console.log('\n--- TEST 4: Non-Admin Roles Blocked from Plan Switching ---');
    const librarianUser = { userId: 'fake-lib-id', role: 'librarian', email: 'librarian@demo-library.com' };
    const libSwitch = await tenantService.switchSubscription(demoTenantId, librarianUser, 'premium', '127.0.0.1');
    assert(libSwitch.status === 403, 'Librarian: Blocked from plan switching with 403');

    const assistantUser = { userId: 'fake-asst-id', role: 'assistant_librarian', email: 'assistant@demo-library.com' };
    const asstSwitch = await tenantService.switchSubscription(demoTenantId, assistantUser, 'premium', '127.0.0.1');
    assert(asstSwitch.status === 403, 'Assistant Librarian: Blocked from plan switching with 403');

    const memberUser = { userId: 'fake-member-id', role: 'member', email: 'member@demo-library.com' };
    const memSwitch = await tenantService.switchSubscription(demoTenantId, memberUser, 'premium', '127.0.0.1');
    assert(memSwitch.status === 403, 'Member: Blocked from plan switching with 403');

    // Clean up test client
    await pool.query('DELETE FROM users WHERE id = $1', [normalUser.id]);
    await pool.query('DELETE FROM tenants WHERE id = $1', [normalTenantId]);

    console.log('\n========================================================================');
    console.log(`ACCESS GUARD TEST SUMMARY: TOTAL=${passed + failed} | PASSED=${passed} | FAILED=${failed}`);
    console.log('========================================================================\n');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Test run error:', err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

run();
