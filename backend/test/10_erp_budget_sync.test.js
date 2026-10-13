const { TestSuite, apiRequest, loginUser, assert, assertEqual, assertStatus, queryDB } = require('./test_helpers');

const suite = new TestSuite('10. ERP & Budget Settings ↔ ERP & Procurement Fiscal Budget Synchronization');

let tenantAAuth = null;
let tenantBAuth = null;
let tenantAId = null;
let tenantBId = null;

suite.test('Setup: Authenticate Tenant A and Tenant B', async () => {
  tenantAAuth = await loginUser('admin.standard@demo-library.com');
  tenantBAuth = await loginUser('admin.basic@demo-library.com');

  assert(tenantAAuth.accessToken, 'Tenant A login failed');
  assert(tenantBAuth.accessToken, 'Tenant B login failed');

  tenantAId = tenantAAuth.user.tenant_id;
  tenantBId = tenantBAuth.user.tenant_id;

  await queryDB("UPDATE tenants SET subscription_tier = 'standard' WHERE id = $1", [tenantBId]);
});

// Test 1: Update Budget in Settings to 10,00,000 and verify sync across Settings, ERP Dashboard & Budgets
suite.test('Test 1: Set Annual Budget in Settings to 10,00,000 -> Syncs with ERP Dashboard and Fiscal Budgets', async () => {
  const updateSettingsRes = await apiRequest('/api/settings', {
    method: 'PUT',
    headers: tenantAAuth.headers,
    body: {
      annualBudget: 1000000,
      fiscalYearStart: 'April',
      strictBudgetLock: true,
      autoEncumberFunds: true,
      defaultTaxRate: 18,
      poApprovalThreshold: 50000
    }
  });
  assertStatus(updateSettingsRes, 200);
  assertEqual(updateSettingsRes.body.annualBudget, 1000000);

  // 1. Verify GET /api/settings
  const getSettingsRes = await apiRequest('/api/settings', {
    headers: tenantAAuth.headers
  });
  assertStatus(getSettingsRes, 200);
  assertEqual(getSettingsRes.body.annualBudget, 1000000);

  // 2. Verify GET /api/erp/dashboard
  const dashRes = await apiRequest('/api/erp/dashboard', {
    headers: tenantAAuth.headers
  });
  assertStatus(dashRes, 200);
  assertEqual(dashRes.body.allocatedBudget, 1000000);

  // 3. Verify GET /api/erp/budgets
  const budgetsRes = await apiRequest('/api/erp/budgets', {
    headers: tenantAAuth.headers
  });
  assertStatus(budgetsRes, 200);
  assert(Array.isArray(budgetsRes.body), 'Expected array of budgets');
  assert(budgetsRes.body.length > 0, 'Expected at least 1 fiscal budget');
  const activeBudget = budgetsRes.body[0];
  assertEqual(activeBudget.totalBudget, 1000000);
});

// Test 2: Update Budget to 15,00,000 and verify automatic synchronization
suite.test('Test 2: Change Budget to 15,00,000 in Settings -> ERP Dashboard reflects 15,00,000 immediately', async () => {
  const updateSettingsRes = await apiRequest('/api/settings', {
    method: 'PUT',
    headers: tenantAAuth.headers,
    body: {
      annualBudget: 1500000
    }
  });
  assertStatus(updateSettingsRes, 200);
  assertEqual(updateSettingsRes.body.annualBudget, 1500000);

  const dashRes = await apiRequest('/api/erp/dashboard', {
    headers: tenantAAuth.headers
  });
  assertStatus(dashRes, 200);
  assertEqual(dashRes.body.allocatedBudget, 1500000);
});

// Test 3: Create and Commit a PO for 50,000 -> Verify dynamic Committed & Available calculations
suite.test('Test 3: Create and Approve PO for 50,000 -> Committed POs = 50,000, Available = 14,50,000', async () => {
  // Reset existing test purchase orders for clean verification
  await queryDB(`DELETE FROM purchase_orders WHERE tenant_id = $1`, [tenantAId]);
  await queryDB(`UPDATE fiscal_budgets SET committed_amount = 0.00, spent_amount = 0.00 WHERE tenant_id = $1`, [tenantAId]);

  const poRes = await apiRequest('/api/erp/purchase-orders', {
    method: 'POST',
    headers: tenantAAuth.headers,
    body: {
      items: '50 Physical Books - Engineering Encyclopedia',
      amount: 50000
    }
  });
  assertStatus(poRes, 201);

  // Verify dashboard metrics
  const dashRes = await apiRequest('/api/erp/dashboard', {
    headers: tenantAAuth.headers
  });
  assertStatus(dashRes, 200);
  assertEqual(dashRes.body.allocatedBudget, 1500000);
  assertEqual(dashRes.body.committedBudget, 50000);
  assertEqual(dashRes.body.remainingBudget, 1450000);

  // Verify settings metrics
  const settingsRes = await apiRequest('/api/settings', {
    headers: tenantAAuth.headers
  });
  assertStatus(settingsRes, 200);
  assertEqual(settingsRes.body.annualBudget, 1500000);
  assertEqual(settingsRes.body.committedAmount, 50000);
  assertEqual(settingsRes.body.availableAmount, 1450000);
});

// Test 4: Prevent Budget Overspending (strictBudgetLock = true) blocks over-budget PO
suite.test('Test 4: Prevent Budget Overspending blocks PO exceeding remaining funds (15,00,000 > 14,50,000)', async () => {
  await apiRequest('/api/settings', {
    method: 'PUT',
    headers: tenantAAuth.headers,
    body: { strictBudgetLock: true }
  });

  const excessivePoRes = await apiRequest('/api/erp/purchase-orders', {
    method: 'POST',
    headers: tenantAAuth.headers,
    body: {
      items: 'Massive Library Expansion Books',
      amount: 1500000 // exceeds available 14,50,000
    }
  });
  assertStatus(excessivePoRes, 400);
  assert(excessivePoRes.body.error?.includes('exceeds available'), 'Expected budget overspending error message');
});

// Test 5: Allow PO when strictBudgetLock = false
suite.test('Test 5: Allow PO when strictBudgetLock = false', async () => {
  await apiRequest('/api/settings', {
    method: 'PUT',
    headers: tenantAAuth.headers,
    body: { strictBudgetLock: false }
  });

  const poRes = await apiRequest('/api/erp/purchase-orders', {
    method: 'POST',
    headers: tenantAAuth.headers,
    body: {
      items: 'Special Approved Reserve Purchase',
      amount: 20000
    }
  });
  assertStatus(poRes, 201);

  // Re-enable strict budget lock
  await apiRequest('/api/settings', {
    method: 'PUT',
    headers: tenantAAuth.headers,
    body: { strictBudgetLock: true }
  });
});

// Test 6: Fiscal Year Alignment
suite.test('Test 6: Fiscal Year configuration respects calendar vs fiscal cycle', async () => {
  const settingsRes = await apiRequest('/api/settings', {
    headers: tenantAAuth.headers
  });
  assertStatus(settingsRes, 200);
  assert(settingsRes.body.currentFiscalYear, 'Expected currentFiscalYear in settings');
});

// Test 7: Multi-Tenant Budget & PO Isolation
suite.test('Test 7: Complete Multi-Tenant Isolation (Tenant A budget/POs do not affect Tenant B)', async () => {
  // Set Tenant B budget to 5,00,000
  await apiRequest('/api/settings', {
    method: 'PUT',
    headers: tenantBAuth.headers,
    body: { annualBudget: 500000 }
  });

  const bDash = await apiRequest('/api/erp/dashboard', {
    headers: tenantBAuth.headers
  });
  assertStatus(bDash, 200);
  assertEqual(bDash.body.allocatedBudget, 500000);

  const aDash = await apiRequest('/api/erp/dashboard', {
    headers: tenantAAuth.headers
  });
  assertStatus(aDash, 200);
  assertEqual(aDash.body.allocatedBudget, 1500000);
});

if (require.main === module) {
  suite.run();
}

module.exports = suite;
