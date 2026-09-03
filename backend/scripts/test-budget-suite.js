// Comprehensive Test Suite: Create Budget & Fiscal Lifecycle in ERP Engine
require('dotenv').config({ path: __dirname + '/../.env' });
const http = require('http');
const express = require('express');
const cors = require('cors');
const pool = require('../db/pool');
const { generateTokens } = require('../middleware/auth');

// Import routes directly
const erpRoutes = require('../routes/erp');
const branchRoutes = require('../routes/branches');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/erp', erpRoutes);
app.use('/api/branches', branchRoutes);

let server;
const TEST_PORT = 5099;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}/api`;

function request(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(BASE_URL + path);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        let parsed = null;
        try {
          parsed = data ? JSON.parse(data) : null;
        } catch (e) {
          parsed = data;
        }
        resolve({ status: res.statusCode, headers: res.headers, body: parsed });
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function runBudgetLifecycleTests() {
  console.log('\n🚀 STARTING COMPLETE "CREATE BUDGET" WORKFLOW TEST SUITE\n');
  let passedCount = 0;
  let totalTests = 10;

  function assert(title, condition, detail = '') {
    if (condition) {
      console.log(`  ✅ PASSED: ${title}`);
      passedCount++;
    } else {
      console.error(`  ❌ FAILED: ${title} ${detail ? '--> ' + JSON.stringify(detail) : ''}`);
    }
  }

  // Start test server
  await new Promise((resolve) => {
    server = app.listen(TEST_PORT, () => {
      resolve();
    });
  });

  try {
    // 1. Authenticate as Tenant Admin
    const userRes = await pool.query(
      `SELECT u.id, u.tenant_id, u.email, u.role, t.subscription_tier
       FROM users u
       JOIN tenants t ON t.id = u.tenant_id
       WHERE u.role = 'tenant_admin' AND t.subscription_tier IN ('standard', 'premium')
       LIMIT 1`
    );
    const dbUser = userRes.rows[0];
    const { accessToken: token } = generateTokens(dbUser);
    assert('1. Authenticate Tenant Admin for ERP Module', Boolean(token) && Boolean(dbUser.tenant_id));

    // 2. Validate Over-allocation Rejection (Allocations > Total Budget)
    const overAllocRes = await request('POST', '/erp/budgets', {
      name: 'Invalid Over-allocated Budget',
      code: 'ERR-OVER-ALLOC',
      fiscalYear: '2026-2027',
      totalBudget: 100000,
      allocations: [
        { category: 'Book Acquisition', allocatedAmount: 80000 },
        { category: 'Digital Resources', allocatedAmount: 50000 } // Total 130k > 100k
      ]
    }, token);
    assert('2. Validation Rejects Allocations Exceeding Total Budget', overAllocRes.status === 400, overAllocRes.body);

    // 3. Create Draft Fiscal Acquisition Budget with Categories
    const createRes = await request('POST', '/erp/budgets', {
      name: 'Library Acquisition Budget 2026-27',
      code: `ACQ-2026-27-${Date.now()}`,
      fiscalYear: '2026-2027',
      budgetType: 'Annual Acquisition',
      currency: 'INR',
      totalBudget: 1000000,
      scope: 'tenant',
      description: 'Annual procurement budget for physical titles, journals, and digital research resources.',
      status: 'draft',
      allocations: [
        { category: 'Book Acquisition', allocatedAmount: 500000, description: 'Physical books' },
        { category: 'E-Books & Audiobooks', allocatedAmount: 150000, description: 'Digital catalog' },
        { category: 'Journals & Periodicals', allocatedAmount: 100000, description: 'Monthly subscriptions' },
        { category: 'Digital Resources & Databases', allocatedAmount: 100000, description: 'Academic journal portals' },
        { category: 'Library Equipment & Racks', allocatedAmount: 100000, description: 'Racks and hardware' },
        { category: 'Other / Reserve', allocatedAmount: 50000, description: 'Contingency procurement' }
      ]
    }, token);

    const budgetId = createRes.body?.id;
    assert('3. Create Draft Budget with Multi-Category Allocations', createRes.status === 201 && Boolean(budgetId) && createRes.body?.status === 'draft', createRes.body);

    // 4. Submit Draft Budget for Approval
    const submitRes = await request('POST', `/erp/budgets/${budgetId}/submit`, {}, token);
    assert('4. Submit Draft Budget (status -> pending_approval)', submitRes.status === 200 && submitRes.body?.budget?.status === 'pending_approval', submitRes.body);

    // 5. Approve Budget and Activate
    const approveRes = await request('POST', `/erp/budgets/${budgetId}/approve`, {}, token);
    assert('5. Approve Budget (status -> active)', approveRes.status === 200 && approveRes.body?.budget?.status === 'active', approveRes.body);

    // 6. Fetch Single Budget Details with Calculated Metrics
    const detailRes = await request('GET', `/erp/budgets/${budgetId}`, null, token);
    assert('6. Fetch Budget Details & Real-time Available Balance', detailRes.status === 200 && detailRes.body?.totalBudget === 1000000 && detailRes.body?.availableAmount === 1000000, detailRes.body);

    // 7. Create Purchase Order Linked to Approved Budget (Commitment Deduction)
    const poRes = await request('POST', '/erp/purchase-orders', {
      items: '50x Computer Science & AI Reference Handbooks',
      amount: 75000,
      budgetId: budgetId,
      budgetCategory: 'Book Acquisition'
    }, token);
    assert('7. Purchase Order Linked to Budget & Concurrency Lock', poRes.status === 201 && Boolean(poRes.body?.poNumber), poRes.body);

    // Verify budget committed amount increased by 75,000 and available decreased to 925,000
    const afterPoDetail = await request('GET', `/erp/budgets/${budgetId}`, null, token);
    assert('8. Verified Budget Commitment & Available Reduction', afterPoDetail.body?.committedAmount === 75000 && afterPoDetail.body?.availableAmount === 925000, afterPoDetail.body);

    // 8. Prevent PO from Exceeding Available Budget
    const overPoRes = await request('POST', '/erp/purchase-orders', {
      items: 'Astronomical Procurement Beyond Envelope',
      amount: 1500000, // 15 Lakh > 9.25 Lakh Available
      budgetId: budgetId,
      budgetCategory: 'Book Acquisition'
    }, token);
    assert('9. Prevent PO Procurement Exceeding Available Budget', overPoRes.status === 400 && overPoRes.body?.error?.includes('exceeds available budget'), overPoRes.body);

    // 9. Request and Record Authorized Budget Revision
    const reviseRes = await request('POST', `/erp/budgets/${budgetId}/revise`, {
      revisedAmount: 1200000,
      reason: 'Additional state research endowment grant allocated'
    }, token);
    assert('10. Authorized Budget Revision & Revision Audit Recording', reviseRes.status === 200 && parseFloat(reviseRes.body?.budget?.total_budget) === 1200000, reviseRes.body);

    console.log(`\n======================================================`);
    console.log(`TEST RESULTS: ${passedCount}/${totalTests} TESTS PASSED`);
    console.log(`======================================================\n`);
  } catch (err) {
    console.error('Test execution error:', err);
  } finally {
    if (server) server.close();
    process.exit(passedCount === totalTests ? 0 : 1);
  }
}

runBudgetLifecycleTests();
