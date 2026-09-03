require('dotenv').config({ path: __dirname + '/../.env' });
const pool = require('../db/pool');
const { RazorpayProvider } = require('../services/paymentProvider');

const API_BASE = 'http://localhost:5000/api';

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

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function runPhase2PaymentSuite() {
  console.log('\n💳 ================================================================');
  console.log('💳 RUNNING PHASE 2 PRODUCTION PAYMENT & SUBSCRIPTION TEST SUITE');
  console.log('💳 ================================================================\n');

  const provider = new RazorpayProvider();

  // 0. Setup a test tenant and membership plans
  const testSubdomain = `p2test${Date.now().toString().slice(-4)}`;
  const tenantRes = await pool.query(
    `INSERT INTO tenants (name, subdomain, subscription_tier, max_branches)
     VALUES ($1, $2, 'standard', 5)
     RETURNING id, name, subdomain`,
    ['Phase 2 Test Library', testSubdomain]
  );
  const tenant = tenantRes.rows[0];

  const planRes = await pool.query(
    `INSERT INTO membership_plans (tenant_id, name, description, monthly_fee, billing_interval, currency, features, is_active)
     VALUES 
     ($1, 'Standard Scholar', 'Standard monthly plan', 199.00, 'monthly', 'INR', '["3 books", "14 days"]'::jsonb, true),
     ($1, 'Premium Fellow', 'Premium monthly plan', 499.00, 'monthly', 'INR', '["8 books", "30 days", "AI Research"]'::jsonb, true)
     RETURNING *`,
    [tenant.id]
  );
  const planStandard = planRes.rows[0];
  const planPremium = planRes.rows[1];

  // -------------------------------------------------------------------------
  console.log('--- TEST 1: End-to-End Registration, Order, Verification & Activation ---');
  // -------------------------------------------------------------------------
  const userEmail = `p2_member_${Date.now()}@example.com`;
  const regRes = await request('/auth/register-member', {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Emily PhaseTwo',
      email: userEmail,
      phoneNumber: '9876500001',
      password: 'Password@123',
      tenantId: tenant.id
    })
  });
  assert(regRes.status === 201, 'User registered in PENDING_PAYMENT state');
  const userId = regRes.data.userId;

  // Create Order (Server-Side Price Calculation)
  const orderRes = await request('/payments/order', {
    method: 'POST',
    body: JSON.stringify({
      userId,
      tenantId: tenant.id,
      planId: planStandard.id,
      amount: 1.00 // Client sends manipulated price
    })
  });
  assert(orderRes.status === 201, 'Payment order generated successfully');
  // 199 + 18% GST = 199 * 1.18 = 234.82
  assert(Number(orderRes.data.amount) === 234.82, `Server ignores client price and calculates 199 + 18% GST = 234.82 (Got ${orderRes.data.amount})`);
  assert(orderRes.data.orderId, 'Gateway order ID generated');
  const paymentId = orderRes.data.paymentId;
  const orderId = orderRes.data.orderId;

  // Cryptographic Signature Verification
  const testPaymentGatewayId = `pay_${Date.now()}`;
  const validSignature = provider.generateTestSignature({
    orderId,
    paymentId: testPaymentGatewayId
  });

  const verifyRes = await request('/payments/verify', {
    method: 'POST',
    body: JSON.stringify({
      paymentId,
      gatewayOrderId: orderId,
      gatewayPaymentId: testPaymentGatewayId,
      gatewaySignature: validSignature
    })
  });
  assert(verifyRes.status === 200, 'Payment verification succeeds');
  assert(verifyRes.data.success === true, 'Verification confirms success');
  assert(verifyRes.data.tokens?.accessToken, 'Valid session access token issued for instant member portal access');

  // DB Verification
  const dbUser = await pool.query(`SELECT is_active, account_status, card_status FROM users WHERE id = $1`, [userId]);
  assert(dbUser.rows[0].account_status === 'ACTIVE', 'User account_status transitioned to ACTIVE in DB');
  assert(dbUser.rows[0].is_active === true, 'User is_active transitioned to true');
  assert(dbUser.rows[0].card_status === 'active', 'Member library card activated');

  const subCheck = await pool.query(`SELECT status, plan_id FROM subscriptions WHERE user_id = $1`, [userId]);
  assert(subCheck.rows.length === 1 && subCheck.rows[0].status === 'ACTIVE', 'Subscription created in ACTIVE state');

  const payCheck = await pool.query(`SELECT status FROM payments WHERE id = $1`, [paymentId]);
  assert(payCheck.rows[0].status === 'SUCCESS', 'Payment record status updated to SUCCESS');

  // -------------------------------------------------------------------------
  console.log('\n--- TEST 2: Failed Payment Handling ---');
  // -------------------------------------------------------------------------
  const failEmail = `p2_fail_${Date.now()}@example.com`;
  const failReg = await request('/auth/register-member', {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Fail Tester',
      email: failEmail,
      password: 'Password@123',
      tenantId: tenant.id
    })
  });
  const failUserId = failReg.data.userId;

  const failOrder = await request('/payments/order', {
    method: 'POST',
    body: JSON.stringify({
      userId: failUserId,
      tenantId: tenant.id,
      planId: planStandard.id
    })
  });

  // Attempt verification with invalid/forged signature
  const forgedSig = 'forged_invalid_signature_xyz_123';
  const failVerify = await request('/payments/verify', {
    method: 'POST',
    body: JSON.stringify({
      paymentId: failOrder.data.paymentId,
      gatewayOrderId: failOrder.data.orderId,
      gatewayPaymentId: `pay_fail_${Date.now()}`,
      gatewaySignature: forgedSig
    })
  });
  assert(failVerify.status === 400, 'Tampered/invalid signature rejected with 400');

  const failDbUser = await pool.query(`SELECT is_active, account_status FROM users WHERE id = $1`, [failUserId]);
  assert(failDbUser.rows[0].account_status === 'PENDING_PAYMENT', 'User remains PENDING_PAYMENT after failed payment');
  assert(failDbUser.rows[0].is_active === false, 'User remains inactive after failed payment');

  const failPayDb = await pool.query(`SELECT status, failure_reason FROM payments WHERE id = $1`, [failOrder.data.paymentId]);
  assert(failPayDb.rows[0].status === 'FAILED', 'Payment record marked FAILED');
  assert(failPayDb.rows[0].failure_reason.length > 0, 'Failure reason logged in payment record');

  // -------------------------------------------------------------------------
  console.log('\n--- TEST 3: Cancelled Payment Handling & Resumption ---');
  // -------------------------------------------------------------------------
  const cancelEmail = `p2_cancel_${Date.now()}@example.com`;
  const cancelReg = await request('/auth/register-member', {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Cancel Tester',
      email: cancelEmail,
      password: 'Password@123',
      tenantId: tenant.id
    })
  });
  const cancelUserId = cancelReg.data.userId;

  const cancelOrder = await request('/payments/order', {
    method: 'POST',
    body: JSON.stringify({
      userId: cancelUserId,
      tenantId: tenant.id,
      planId: planStandard.id
    })
  });

  const cancelRes = await request('/payments/cancel', {
    method: 'POST',
    body: JSON.stringify({
      paymentId: cancelOrder.data.paymentId,
      orderId: cancelOrder.data.orderId
    })
  });
  assert(cancelRes.status === 200, 'Payment cancel endpoint returned 200');

  const cancelPayDb = await pool.query(`SELECT status FROM payments WHERE id = $1`, [cancelOrder.data.paymentId]);
  assert(cancelPayDb.rows[0].status === 'CANCELLED', 'Payment record marked CANCELLED');

  const cancelDbUser = await pool.query(`SELECT is_active, account_status FROM users WHERE id = $1`, [cancelUserId]);
  assert(cancelDbUser.rows[0].account_status === 'PENDING_PAYMENT', 'User remains PENDING_PAYMENT after cancellation');

  // Retry cancelled payment
  const retryOrder = await request('/payments/retry', {
    method: 'POST',
    body: JSON.stringify({
      paymentId: cancelOrder.data.paymentId,
      tenantId: tenant.id,
      userId: cancelUserId
    })
  });
  assert(retryOrder.status === 201, 'User can retry and generate fresh order after cancellation');
  assert(retryOrder.data.orderId !== cancelOrder.data.orderId, 'Retry generates new unique gateway order ID');

  // -------------------------------------------------------------------------
  console.log('\n--- TEST 4: Webhook Deduplication & Idempotency ---');
  // -------------------------------------------------------------------------
  const webhookEventId = `evt_test_${Date.now()}`;
  const webhookPayload = {
    id: webhookEventId,
    event: 'payment.captured',
    payload: {
      payment: {
        entity: {
          id: `pay_wh_${Date.now()}`,
          order_id: retryOrder.data.orderId,
          amount: 23482,
          currency: 'INR',
          status: 'captured'
        }
      }
    }
  };
  const rawPayloadStr = JSON.stringify(webhookPayload);
  const webhookSig = provider.generateWebhookSignature({ rawBody: rawPayloadStr });

  // First Webhook Call
  const whRes1 = await fetch(`${API_BASE}/payments/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-razorpay-signature': webhookSig
    },
    body: rawPayloadStr
  });
  const whData1 = await whRes1.json();
  assert(whRes1.status === 200 && whData1.status === 'processed', 'First webhook call successfully processed');

  // Duplicate Webhook Call with same Event ID
  const whRes2 = await fetch(`${API_BASE}/payments/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-razorpay-signature': webhookSig
    },
    body: rawPayloadStr
  });
  const whData2 = await whRes2.json();
  assert(whRes2.status === 200 && whData2.status === 'already_processed', 'Duplicate webhook safely recognized as already_processed (Idempotent)');

  // Verify only 1 active subscription created
  const retrySubCheck = await pool.query(`SELECT COUNT(*) AS count FROM subscriptions WHERE user_id = $1`, [cancelUserId]);
  assert(parseInt(retrySubCheck.rows[0].count, 10) === 1, 'Exactly ONE subscription created despite multiple webhook triggers');

  // -------------------------------------------------------------------------
  console.log('\n--- TEST 5: Plan Change Before Payment ---');
  // -------------------------------------------------------------------------
  const planChangeEmail = `p2_change_${Date.now()}@example.com`;
  const planChangeReg = await request('/auth/register-member', {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Plan Changer',
      email: planChangeEmail,
      password: 'Password@123',
      tenantId: tenant.id
    })
  });
  const planChangeUserId = planChangeReg.data.userId;

  // Select Plan Standard (199 + 18% = 234.82)
  const orderA = await request('/payments/order', {
    method: 'POST',
    body: JSON.stringify({
      userId: planChangeUserId,
      tenantId: tenant.id,
      planId: planStandard.id
    })
  });
  assert(Number(orderA.data.amount) === 234.82, 'Initial Standard order amount is 234.82');

  // Change to Plan Premium (499 + 18% = 588.82)
  const orderB = await request('/payments/order', {
    method: 'POST',
    body: JSON.stringify({
      userId: planChangeUserId,
      tenantId: tenant.id,
      planId: planPremium.id
    })
  });
  assert(Number(orderB.data.amount) === 588.82, `Plan change generates new order with recalculated price 499 + 18% = 588.82 (Got ${orderB.data.amount})`);

  // -------------------------------------------------------------------------
  console.log('\n--- TEST 6: User & Tenant Security / IDOR Protection ---');
  // -------------------------------------------------------------------------
  // Attempt to create order for a user not belonging to tenant
  const fakeTenantRes = await request('/payments/order', {
    method: 'POST',
    body: JSON.stringify({
      userId: planChangeUserId,
      tenantId: '00000000-0000-0000-0000-000000000000',
      planId: planPremium.id
    })
  });
  assert(fakeTenantRes.status === 404, 'Rejects payment order for non-existent/cross tenant (404)');

  // Attempt to select inactive / fake plan
  const fakePlanRes = await request('/payments/order', {
    method: 'POST',
    body: JSON.stringify({
      userId: planChangeUserId,
      tenantId: tenant.id,
      planId: '00000000-0000-0000-0000-000000000000'
    })
  });
  assert(fakePlanRes.status === 400, 'Rejects invalid/non-existent plan ID (400)');

  // -------------------------------------------------------------------------
  console.log('\n--- TEST 7: Payment History & Invoice Inspection ---');
  // -------------------------------------------------------------------------
  // Fetch active member's payment history with auth token
  const historyRes = await request('/payments/history', {
    headers: { Authorization: `Bearer ${verifyRes.data.tokens.accessToken}` }
  });
  assert(historyRes.status === 200, 'Member can fetch their own payment history (200)');
  assert(historyRes.data.payments?.length > 0, 'Payment history contains verified transactions');
  assert(historyRes.data.payments[0].status === 'SUCCESS', 'Payment history entry shows SUCCESS status');

  // Clean up test records
  await pool.query(`DELETE FROM tenants WHERE id = $1`, [tenant.id]);

  console.log('\n================================================================');
  console.log(`🏁 PHASE 2 TEST SUITE COMPLETE: ${passCount} PASSED, ${failCount} FAILED`);
  console.log('================================================================\n');

  if (failCount > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runPhase2PaymentSuite().catch(err => {
  console.error('Phase 2 Test Suite Error:', err);
  process.exit(1);
});
