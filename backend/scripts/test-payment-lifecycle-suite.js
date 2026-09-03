require('dotenv').config({ path: __dirname + '/../.env' });
const pool = require('../db/pool');
const paymentService = require('../services/paymentService');
const { RazorpayProvider } = require('../services/paymentProvider');
const bcrypt = require('bcryptjs');

let passCount = 0;
let failCount = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passCount++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failCount++;
  }
}

async function runPaymentLifecycleSuite() {
  console.log('\n💳 ========================================================');
  console.log('💳 RUNNING PAID REGISTRATION & PAYMENT LIFECYCLE TEST SUITE');
  console.log('💳 ========================================================\n');

  const provider = new RazorpayProvider();

  // 1. Setup Test Tenant & Branch
  const testSubdomain = `paytest${Date.now().toString().slice(-4)}`;
  const tenantRes = await pool.query(
    `INSERT INTO tenants (name, subdomain, subscription_tier, max_branches)
     VALUES ($1, $2, 'standard', 5)
     RETURNING id, name, subdomain`,
    ['Payment Test Library', testSubdomain]
  );
  const tenant = tenantRes.rows[0];

  const branchRes = await pool.query(
    `INSERT INTO branches (tenant_id, name, code, address)
     VALUES ($1, 'Main Branch', 'PMAIN', '123 Pay St')
     RETURNING id`,
    [tenant.id]
  );
  const branch = branchRes.rows[0];

  // 2. Setup Membership Plan
  const planRes = await pool.query(
    `INSERT INTO membership_plans (tenant_id, name, description, monthly_fee, billing_interval, currency, features, is_active)
     VALUES ($1, 'Scholar Test Tier', 'Test membership plan', 299.00, 'monthly', 'INR', '["Test Feature 1", "Test Feature 2"]'::jsonb, true)
     RETURNING *`,
    [tenant.id]
  );
  const plan = planRes.rows[0];

  console.log('--- TEST 1: Pending Member Registration ---');
  const passwordHash = await bcrypt.hash('secret123', 10);
  const regResult = await paymentService.registerPendingMember({
    tenantId: tenant.id,
    branchId: branch.id,
    fullName: 'David PaymentTester',
    email: `david_${Date.now()}@example.com`,
    phoneNumber: '9876543210',
    passwordHash
  });

  assert(regResult.userId, 'User created with valid UUID');

  // Verify DB state is PENDING_PAYMENT and inactive
  const userCheck = await pool.query(`SELECT is_active, account_status FROM users WHERE id = $1`, [regResult.userId]);
  assert(userCheck.rows[0].account_status === 'PENDING_PAYMENT', 'User account_status is PENDING_PAYMENT');
  assert(userCheck.rows[0].is_active === false, 'User is_active is false before payment');

  console.log('\n--- TEST 2: Server-Side Price Calculation & Order Creation ---');
  const order = await paymentService.createPaymentOrder({
    userId: regResult.userId,
    tenantId: tenant.id,
    planId: plan.id
  });

  assert(order.orderId, 'Gateway order ID generated');
  assert(Number(order.amount) === 352.82, `Server-side total calculated accurately with 18% GST (Expected 352.82, Got ${order.amount})`);
  assert(order.currency === 'INR', 'Currency verified as INR');

  console.log('\n--- TEST 3: Cryptographic Signature Verification ---');
  const testPaymentId = `pay_${Date.now()}`;
  const validSignature = provider.generateTestSignature({
    orderId: order.orderId,
    paymentId: testPaymentId
  });

  const isSigValid = provider.verifyPaymentSignature({
    orderId: order.orderId,
    paymentId: testPaymentId,
    signature: validSignature
  });
  assert(isSigValid === true, 'Valid HMAC SHA256 signature passes cryptographic verification');

  const isInvalidSig = provider.verifyPaymentSignature({
    orderId: order.orderId,
    paymentId: testPaymentId,
    signature: 'bad_forged_signature_xyz'
  });
  assert(isInvalidSig === false, 'Tampered/Forged signature correctly rejected');

  console.log('\n--- TEST 4: Atomic Payment Verification & Account Activation ---');
  const verifyRes = await paymentService.verifyPayment({
    paymentId: order.paymentId,
    gatewayOrderId: order.orderId,
    gatewayPaymentId: testPaymentId,
    gatewaySignature: validSignature,
    ipAddress: '127.0.0.1'
  });

  assert(verifyRes.success === true, 'Verification returns success true');
  assert(verifyRes.tokens?.accessToken, 'JWT Access token issued for instant login');

  // Verify database post-activation state
  const activatedUser = await pool.query(
    `SELECT is_active, account_status, membership_plan_id, card_status FROM users WHERE id = $1`,
    [regResult.userId]
  );
  assert(activatedUser.rows[0].account_status === 'ACTIVE', 'User account_status updated to ACTIVE');
  assert(activatedUser.rows[0].is_active === true, 'User is_active updated to true');
  assert(activatedUser.rows[0].card_status === 'active', 'Member library card is activated');

  const subCheck = await pool.query(`SELECT status, plan_id FROM subscriptions WHERE user_id = $1`, [regResult.userId]);
  assert(subCheck.rows[0]?.status === 'ACTIVE', 'Subscription created with ACTIVE status');

  const paymentCheck = await pool.query(`SELECT status, receipt_number FROM payments WHERE id = $1`, [order.paymentId]);
  assert(paymentCheck.rows[0].status === 'SUCCESS', 'Payment status updated to SUCCESS');

  console.log('\n--- TEST 5: Verification Idempotency ---');
  const dupVerifyRes = await paymentService.verifyPayment({
    paymentId: order.paymentId,
    gatewayOrderId: order.orderId,
    gatewayPaymentId: testPaymentId,
    gatewaySignature: validSignature,
    ipAddress: '127.0.0.1'
  });
  assert(dupVerifyRes.alreadyProcessed === true, 'Duplicate verification request safely returns existing confirmed state');

  const subCount = await pool.query(`SELECT COUNT(*)::int AS count FROM subscriptions WHERE user_id = $1`, [regResult.userId]);
  assert(subCount.rows[0].count === 1, 'No duplicate subscriptions created on duplicate verification');

  console.log('\n--- TEST 6: Webhook Processing & Deduplication ---');
  const webhookEventId = `evt_${Date.now()}`;
  const webhookPayload = {
    id: webhookEventId,
    event: 'payment.captured',
    payload: {
      payment: {
        entity: {
          id: `pay_wh_${Date.now()}`,
          order_id: order.orderId,
          amount: 35282,
          currency: 'INR'
        }
      }
    }
  };

  const webhookSig = provider.generateWebhookSignature({
    rawBody: JSON.stringify(webhookPayload)
  });

  const whRes = await paymentService.processWebhook({
    rawBody: JSON.stringify(webhookPayload),
    signature: webhookSig,
    event: webhookPayload,
    ipAddress: '127.0.0.1'
  });
  assert(whRes.status === 'processed', 'Webhook processed successfully');

  // Test duplicate webhook
  const dupWhRes = await paymentService.processWebhook({
    rawBody: JSON.stringify(webhookPayload),
    signature: webhookSig,
    event: webhookPayload,
    ipAddress: '127.0.0.1'
  });
  assert(dupWhRes.status === 'already_processed', 'Duplicate webhook event safely recognized as already_processed');

  console.log('\n--- TEST 7: Payment History & Admin Ledger ---');
  const history = await paymentService.getUserPaymentHistory({
    userId: regResult.userId,
    tenantId: tenant.id
  });
  assert(history.length >= 1, 'Member can fetch their verified payment history');
  assert(history[0].status === 'SUCCESS', 'Payment history entry has SUCCESS status');

  const adminLedger = await paymentService.getAdminPayments({
    tenantId: tenant.id,
    page: 1,
    limit: 10
  });
  assert(adminLedger.payments.length >= 1, 'Admin ledger returns tenant payments');
  console.log('\n--- TEST 8: Tenant Paid Registration & Workspace Activation ---');
  const tPasswordHash = await bcrypt.hash('secretTenant123', 10);
  const tenantOrder = await paymentService.createTenantPaymentOrder({
    orgName: 'Metro Public University Library',
    subdomain: `metropay${Date.now().toString().slice(-4)}`,
    adminName: 'Dean Metro',
    adminEmail: `dean_${Date.now()}@metrolib.edu`,
    passwordHash: tPasswordHash,
    tier: 'standard'
  });

  assert(tenantOrder.orderId, 'Tenant payment order created');
  assert(Number(tenantOrder.amount) === 18878.82, `Tenant Standard plan calculated accurately with 18% GST (Expected 18878.82, Got ${tenantOrder.amount})`);

  // Verify tenant is initially inactive
  const tCheck = await pool.query(`SELECT is_active FROM tenants WHERE id = $1`, [tenantOrder.tenantId]);
  assert(tCheck.rows[0].is_active === false, 'Tenant is_active is false before verified payment');

  const uCheck = await pool.query(`SELECT is_active, account_status FROM users WHERE id = $1`, [tenantOrder.userId]);
  assert(uCheck.rows[0].account_status === 'PENDING_PAYMENT', 'Tenant admin account_status is PENDING_PAYMENT before payment');

  const tPaymentId = `pay_t_${Date.now()}`;
  const tSignature = provider.generateTestSignature({
    orderId: tenantOrder.orderId,
    paymentId: tPaymentId
  });

  const tVerifyRes = await paymentService.verifyTenantPayment({
    paymentId: tenantOrder.paymentId,
    gatewayOrderId: tenantOrder.orderId,
    gatewayPaymentId: tPaymentId,
    gatewaySignature: tSignature,
    ipAddress: '127.0.0.1'
  });

  assert(tVerifyRes.success === true, 'Tenant payment verification returns success true');
  assert(tVerifyRes.tokens?.accessToken, 'Access tokens issued for Tenant Admin workspace launch');

  const tActiveCheck = await pool.query(`SELECT is_active FROM tenants WHERE id = $1`, [tenantOrder.tenantId]);
  assert(tActiveCheck.rows[0].is_active === true, 'Tenant is_active updated to true after verified payment');

  const uActiveCheck = await pool.query(`SELECT is_active, account_status FROM users WHERE id = $1`, [tenantOrder.userId]);
  assert(uActiveCheck.rows[0].account_status === 'ACTIVE', 'Tenant admin account_status updated to ACTIVE');

  // Cleanup test tenants
  await pool.query(`DELETE FROM tenants WHERE id IN ($1, $2)`, [tenant.id, tenantOrder.tenantId]);

  console.log('\n========================================');
  console.log(`🏁 PAID REGISTRATION & PAYMENT SUITE: ${passCount} PASSED, ${failCount} FAILED`);
  console.log('========================================\n');

  await pool.end();
  if (failCount > 0) process.exit(1);
}

runPaymentLifecycleSuite().catch((err) => {
  console.error('Test suite uncaught error:', err);
  process.exit(1);
});
