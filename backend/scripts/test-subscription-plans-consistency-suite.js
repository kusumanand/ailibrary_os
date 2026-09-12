const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const pool = require('../db/pool');
const { SUBSCRIPTION_PLANS, PLANS_LIST, getPlan } = require('../config/plans');
const { PLAN_FEATURE_FLAGS, SUBSCRIPTION_FEATURE_FLAGS, getRequiredPlanForFeature } = require('../config/featureFlags');
const fs = require('fs');

const BASE_URL = 'http://localhost:5000/api';

async function run() {
  console.log('======================================================================');
  console.log('=== LIBRARICORE: SUBSCRIPTION, PLANS & PRICING CONSISTENCY SUITE ===');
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
    // -------------------------------------------------------------
    // SECTION 1: CANONICAL PLAN CONFIGURATION PARITY
    // -------------------------------------------------------------
    console.log('--- SECTION 1: Canonical Plan & Pricing Configuration ---');
    assert(SUBSCRIPTION_PLANS.basic.monthlyPrice === 199, 'Basic monthly price matches Landing Page (₹199)');
    assert(SUBSCRIPTION_PLANS.basic.annualPrice === 2299, 'Basic annual price matches Landing Page (₹2,299)');
    assert(SUBSCRIPTION_PLANS.standard.monthlyPrice === 299, 'Standard monthly price matches Landing Page (₹299)');
    assert(SUBSCRIPTION_PLANS.standard.annualPrice === 3499, 'Standard annual price matches Landing Page (₹3,499)');
    assert(SUBSCRIPTION_PLANS.premium.monthlyPrice === 399, 'Premium monthly price matches Landing Page (₹399)');
    assert(SUBSCRIPTION_PLANS.premium.annualPrice === 4699, 'Premium annual price matches Landing Page (₹4,699)');

    assert(SUBSCRIPTION_PLANS.basic.name === 'Basic', 'Basic plan name is "Basic"');
    assert(SUBSCRIPTION_PLANS.standard.name === 'Standard', 'Standard plan name is "Standard"');
    assert(SUBSCRIPTION_PLANS.premium.name === 'Premium', 'Premium plan name is "Premium"');

    assert(SUBSCRIPTION_PLANS.basic.maxBranches === 1, 'Basic max branches is 1');
    assert(SUBSCRIPTION_PLANS.standard.maxBranches === 5, 'Standard max branches is 5');
    assert(SUBSCRIPTION_PLANS.premium.maxBranches === 999, 'Premium max branches is 999 (Unlimited)');

    assert(SUBSCRIPTION_PLANS.basic.maxBooks === 5000, 'Basic max books is 5,000');
    assert(SUBSCRIPTION_PLANS.standard.maxBooks === 25000, 'Standard max books is 25,000');
    assert(SUBSCRIPTION_PLANS.premium.maxBooks === null && SUBSCRIPTION_PLANS.premium.limits.books === 'Unlimited', 'Premium has Unlimited Book Inventory (NOT 100,000)');

    // -------------------------------------------------------------
    // SECTION 2: FRONTEND & BACKEND CONFIG PARITY
    // -------------------------------------------------------------
    console.log('\n--- SECTION 2: Frontend & Backend Config Synchronization ---');
    const frontendConfigPath = path.join(__dirname, '../../frontend/config/plans.js');
    assert(fs.existsSync(frontendConfigPath), 'Frontend canonical config exists at frontend/config/plans.js');
    const frontendContent = fs.readFileSync(frontendConfigPath, 'utf8');
    assert(frontendContent.includes('monthlyPrice: 199'), 'Frontend config contains Basic price 199');
    assert(frontendContent.includes('monthlyPrice: 299'), 'Frontend config contains Standard price 299');
    assert(frontendContent.includes('monthlyPrice: 399'), 'Frontend config contains Premium price 399');

    // -------------------------------------------------------------
    // SECTION 3: DATABASE SCHEMA & DATA PARITY
    // -------------------------------------------------------------
    console.log('\n--- SECTION 3: Database subscription_plans Table Parity ---');
    const dbPlans = (await pool.query(`SELECT id, name, price, max_branches FROM subscription_plans ORDER BY price ASC`)).rows;
    assert(dbPlans.length === 3, 'Database contains exactly 3 subscription plans');

    const dbBasic = dbPlans.find(p => p.id === 'basic');
    const dbStandard = dbPlans.find(p => p.id === 'standard');
    const dbPremium = dbPlans.find(p => p.id === 'premium');

    assert(Number(dbBasic?.price) === 199, `Database Basic plan price is 199.00 (Got ${dbBasic?.price})`);
    assert(Number(dbStandard?.price) === 299, `Database Standard plan price is 299.00 (Got ${dbStandard?.price})`);
    assert(Number(dbPremium?.price) === 399, `Database Premium plan price is 399.00 (Got ${dbPremium?.price})`);

    assert(dbBasic?.name === 'Basic', `Database Basic name is "Basic" (Got ${dbBasic?.name})`);
    assert(dbStandard?.name === 'Standard', `Database Standard name is "Standard" (Got ${dbStandard?.name})`);
    assert(dbPremium?.name === 'Premium', `Database Premium name is "Premium" (Got ${dbPremium?.name})`);

    assert(dbBasic?.max_branches === 1, 'Database Basic max branches is 1');
    assert(dbStandard?.max_branches === 5, 'Database Standard max branches is 5');
    assert(dbPremium?.max_branches === 999, 'Database Premium max branches is 999');

    // -------------------------------------------------------------
    // SECTION 4: BACKEND BILLING & PRICE CALCULATION PARITY
    // -------------------------------------------------------------
    console.log('\n--- SECTION 4: Payment Order Price Calculation Parity ---');
    // Test Basic tenant initiate
    const randSub = `testsub${Date.now().toString().slice(-6)}`;
    const basicOrderRes = await fetch(`${BASE_URL}/payments/tenant/initiate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orgName: 'Price Test Library',
        subdomain: randSub,
        adminName: 'Price Tester',
        adminEmail: `tester.${randSub}@pricecheck.org`,
        password: 'Password123!',
        tier: 'basic'
      })
    });
    const basicOrder = await basicOrderRes.json();
    // 199 + 18% GST (35.82) = 234.82
    assert(basicOrder.baseAmount === 199, `Basic order baseAmount is ₹199 (Got ${basicOrder.baseAmount})`);
    assert(basicOrder.taxAmount === 35.82, `Basic order taxAmount is ₹35.82 (Got ${basicOrder.taxAmount})`);
    assert(basicOrder.amount === 234.82, `Basic order total payable is ₹234.82 (Got ${basicOrder.amount})`);

    // Clean up test tenant
    if (basicOrder?.orderId) {
      await pool.query(`DELETE FROM users WHERE email = $1`, [`tester.${randSub}@pricecheck.org`]);
      await pool.query(`DELETE FROM tenants WHERE subdomain = $1`, [randSub]);
    }

    // -------------------------------------------------------------
    // SECTION 5: FEATURE FLAG & LIMIT ENFORCEMENT PARITY
    // -------------------------------------------------------------
    console.log('\n--- SECTION 5: Feature Flag & Limit Enforcement Parity ---');
    assert(PLAN_FEATURE_FLAGS.basic.has('SINGLE_BRANCH'), 'Basic has SINGLE_BRANCH');
    assert(!PLAN_FEATURE_FLAGS.basic.has('MULTI_BRANCH'), 'Basic does not have MULTI_BRANCH');
    assert(!PLAN_FEATURE_FLAGS.basic.has('ERP'), 'Basic does not have ERP');
    assert(!PLAN_FEATURE_FLAGS.basic.has('AI_ENGINE'), 'Basic does not have AI_ENGINE');

    assert(PLAN_FEATURE_FLAGS.standard.has('MULTI_BRANCH'), 'Standard has MULTI_BRANCH');
    assert(PLAN_FEATURE_FLAGS.standard.has('ERP'), 'Standard has ERP');
    assert(PLAN_FEATURE_FLAGS.standard.has('SMS'), 'Standard has SMS');
    assert(!PLAN_FEATURE_FLAGS.standard.has('AI_ENGINE'), 'Standard does not have AI_ENGINE');

    assert(PLAN_FEATURE_FLAGS.premium.has('MULTI_BRANCH'), 'Premium has MULTI_BRANCH');
    assert(PLAN_FEATURE_FLAGS.premium.has('ERP'), 'Premium has ERP');
    assert(PLAN_FEATURE_FLAGS.premium.has('DRM'), 'Premium has DRM');
    assert(PLAN_FEATURE_FLAGS.premium.has('AI_ENGINE'), 'Premium has AI_ENGINE');
    assert(PLAN_FEATURE_FLAGS.premium.has('2FA'), 'Premium has 2FA');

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
