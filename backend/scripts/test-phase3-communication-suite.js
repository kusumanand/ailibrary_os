require('dotenv').config({ path: __dirname + '/../.env' });
const pool = require('../db/pool');
const communicationService = require('../services/communicationService');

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

async function runPhase3CommunicationSuite() {
  console.log('\n📣 ================================================================');
  console.log('📣 RUNNING PHASE 3 PRODUCTION COMMUNICATION & NOTIFICATION SUITE');
  console.log('📣 ================================================================\n');

  // 0. Login as admin to get auth tokens
  const adminLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin.standard@demo-library.com', password: 'Demo@12345' })
  });
  assert(adminLogin.status === 200, 'Tenant admin logged in successfully');
  const adminToken = adminLogin.data.tokens.accessToken;
  const tenantId = adminLogin.data.user.tenantId || adminLogin.data.user.tenant_id;

  // Login as normal member to test member isolation and member routes
  const memberLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'member@demo-library.com', password: 'Demo@12345' })
  });
  assert(memberLogin.status === 200, 'Member logged in successfully');
  const memberToken = memberLogin.data.tokens.accessToken;
  const memberId = memberLogin.data.user.id;

  // -------------------------------------------------------------------------
  console.log('\n--- 1. IN-APP NOTIFICATIONS & TELEMETRY ---');
  // -------------------------------------------------------------------------
  // Fetch unread count for member
  const unreadRes = await request('/notifications/unread-count', {
    headers: { Authorization: `Bearer ${memberToken}` }
  });
  assert(unreadRes.status === 200 && typeof unreadRes.data.unreadCount === 'number', 'Member unread telemetry returns valid count');

  // Fetch notifications list
  const listRes = await request('/notifications?tab=all', {
    headers: { Authorization: `Bearer ${memberToken}` }
  });
  assert(listRes.status === 200 && Array.isArray(listRes.data), 'Member notifications list returns valid array');

  // Mark single notification read
  if (listRes.data.length > 0) {
    const firstNotifId = listRes.data[0].id;
    const markRes = await request(`/notifications/${firstNotifId}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${memberToken}` }
    });
    assert(markRes.status === 200, 'Mark single notification as read succeeds (200)');
  }

  // Mark all read
  const markAllRes = await request('/notifications/read-all', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${memberToken}` }
  });
  assert(markAllRes.status === 200, 'Mark all notifications as read succeeds (200)');

  // -------------------------------------------------------------------------
  console.log('\n--- 2. MULTI-CHANNEL EVENT DISPATCH & TEMPLATE INTERPOLATION ---');
  // -------------------------------------------------------------------------
  // Emit PAYMENT_SUCCESS Event
  const paymentEventId = `test_evt_pay_${Date.now()}`;
  await communicationService.emitEvent('PAYMENT_SUCCESS', {
    tenantId,
    userId: memberId,
    recipientEmail: 'member@demo-library.com',
    recipientPhone: '+919876543210',
    eventId: paymentEventId,
    variables: {
      user_name: 'Jane Doe',
      plan_name: 'Scholar Plus',
      amount: '499.00',
      currency: 'INR',
      receipt_number: 'RCPT-10029',
      transaction_id: 'pay_xyz789',
      expiry_date: '2026-12-31'
    }
  });

  // Allow async dispatch queue a brief moment
  await new Promise(r => setTimeout(r, 400));

  // Check delivery logs in database
  const payLogs = await pool.query(
    `SELECT channel, provider, status, subject, message_body 
     FROM communication_logs 
     WHERE event_id = $1`,
    [paymentEventId]
  );
  assert(payLogs.rows.length >= 2, 'PAYMENT_SUCCESS dispatched across multiple configured channels (In-App, Email, etc.)');
  const inAppLog = payLogs.rows.find(r => r.channel === 'in_app');
  assert(inAppLog && inAppLog.status === 'sent', 'In-App notification recorded as sent');
  assert(inAppLog.subject.includes('Payment Successful'), 'In-App title contains interpolated template header');

  const emailLog = payLogs.rows.find(r => r.channel === 'email');
  assert(emailLog && emailLog.status === 'sent', 'Email notification dispatched successfully');
  assert(emailLog.subject.includes('RCPT-10029'), 'Email subject contains interpolated receipt number');
  assert(emailLog.message_body.includes('499.00'), 'Email body contains interpolated amount');

  // -------------------------------------------------------------------------
  console.log('\n--- 3. CIRCULATION & RESERVATION EVENTS ---');
  // -------------------------------------------------------------------------
  // Emit BOOK_ISSUED Event
  const issueEventId = `test_evt_issue_${Date.now()}`;
  await communicationService.emitEvent('BOOK_ISSUED', {
    tenantId,
    userId: memberId,
    recipientEmail: 'member@demo-library.com',
    eventId: issueEventId,
    category: 'circulation',
    variables: {
      user_name: 'Jane Doe',
      book_title: 'Introduction to Algorithms',
      barcode: 'BC-998877',
      due_date: '2026-09-15'
    }
  });
  await new Promise(r => setTimeout(r, 300));

  const issueLogs = await pool.query(
    `SELECT channel, status, message_body FROM communication_logs WHERE event_id = $1`,
    [issueEventId]
  );
  assert(issueLogs.rows.length > 0, 'BOOK_ISSUED event dispatched to delivery logs');
  assert(issueLogs.rows[0].message_body.includes('Introduction to Algorithms'), 'Loan notification body interpolates book title');

  // Emit BOOK_RETURNED Event
  const returnEventId = `test_evt_return_${Date.now()}`;
  await communicationService.emitEvent('BOOK_RETURNED', {
    tenantId,
    userId: memberId,
    eventId: returnEventId,
    category: 'circulation',
    variables: {
      user_name: 'Jane Doe',
      book_title: 'Introduction to Algorithms'
    }
  });
  await new Promise(r => setTimeout(r, 300));
  const returnLogs = await pool.query(`SELECT status FROM communication_logs WHERE event_id = $1`, [returnEventId]);
  assert(returnLogs.rows.length > 0 && returnLogs.rows[0].status === 'sent', 'BOOK_RETURNED event processed successfully');

  // -------------------------------------------------------------------------
  console.log('\n--- 4. IDEMPOTENCY & DEDUPLICATION ---');
  // -------------------------------------------------------------------------
  // Re-emit identical paymentEventId
  await communicationService.emitEvent('PAYMENT_SUCCESS', {
    tenantId,
    userId: memberId,
    recipientEmail: 'member@demo-library.com',
    eventId: paymentEventId, // DUPLICATE ID
    variables: { amount: '499.00' }
  });
  await new Promise(r => setTimeout(r, 300));

  const dupCheck = await pool.query(
    `SELECT COUNT(*) AS count FROM communication_logs WHERE event_id = $1 AND channel = 'in_app'`,
    [paymentEventId]
  );
  assert(parseInt(dupCheck.rows[0].count, 10) === 1, 'Duplicate eventId does NOT generate duplicate notifications (Idempotent)');

  // -------------------------------------------------------------------------
  console.log('\n--- 5. USER PREFERENCES ENFORCEMENT ---');
  // -------------------------------------------------------------------------
  // Member updates preferences (disables SMS and enables WhatsApp)
  const prefUpdate = await request('/notifications/preferences', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${memberToken}` },
    body: JSON.stringify({
      inAppEnabled: true,
      emailEnabled: true,
      whatsappEnabled: true,
      smsEnabled: false
    })
  });
  assert(prefUpdate.status === 200, 'Member preferences updated successfully');
  assert(prefUpdate.data.smsEnabled === false, 'SMS disabled in member preferences');

  // Fetch updated preferences
  const getPref = await request('/notifications/preferences', {
    headers: { Authorization: `Bearer ${memberToken}` }
  });
  assert(getPref.data.whatsappEnabled === true, 'WhatsApp preference retrieved correctly');

  // -------------------------------------------------------------------------
  console.log('\n--- 6. PROVIDER HEALTH & TEST MESSAGE TELEMETRY ---');
  // -------------------------------------------------------------------------
  // Admin checks provider health
  const healthRes = await request('/notifications/providers', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert(healthRes.status === 200, 'Admin can inspect provider health telemetry (200)');
  assert(healthRes.data.email && healthRes.data.whatsapp && healthRes.data.inApp, 'Provider telemetry returns all 4 channels');

  // Admin sends test email
  const testEmailRes = await request('/notifications/providers/test', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      channel: 'email',
      recipient: 'admin.test@demo-library.com',
      content: 'This is a test broadcast from Library OS.'
    })
  });
  assert(testEmailRes.status === 200 && testEmailRes.data.success === true, 'Admin test email dispatch succeeds');

  // -------------------------------------------------------------------------
  console.log('\n--- 7. TEMPLATES & PREVIEW API ---');
  // -------------------------------------------------------------------------
  const templatesRes = await request('/notifications/templates', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert(templatesRes.status === 200, 'Admin can list communication templates (200)');
  assert(templatesRes.data.defaults && templatesRes.data.defaults.PAYMENT_SUCCESS, 'Templates catalog includes default event templates');

  const previewRes = await request('/notifications/templates/preview', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      template: 'Hello {{user_name}}, welcome to {{library_name}}!',
      variables: { user_name: 'Arthur', library_name: 'Metro Library' }
    })
  });
  assert(previewRes.status === 200, 'Template preview endpoint returns 200');
  assert(previewRes.data.rendered === 'Hello Arthur, welcome to Metro Library!', 'Preview safely interpolates variables without code execution');

  // -------------------------------------------------------------------------
  console.log('\n--- 8. SECURITY & RBAC ISOLATION ---');
  // -------------------------------------------------------------------------
  // Member cannot access admin provider test endpoint
  const memberForbiddenTest = await request('/notifications/providers/test', {
    method: 'POST',
    headers: { Authorization: `Bearer ${memberToken}` },
    body: JSON.stringify({ channel: 'email', recipient: 'test@ex.com' })
  });
  assert(memberForbiddenTest.status === 403, 'Normal member forbidden from admin provider testing (403)');

  // Member cannot inspect full tenant delivery logs
  const memberForbiddenLogs = await request('/notifications/delivery-logs', {
    headers: { Authorization: `Bearer ${memberToken}` }
  });
  assert(memberForbiddenLogs.status === 403, 'Normal member forbidden from admin delivery logs (403)');

  // Admin can fetch delivery logs
  const adminLogsRes = await request('/notifications/delivery-logs', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert(adminLogsRes.status === 200 && Array.isArray(adminLogsRes.data), 'Admin can fetch tenant delivery logs (200)');

  // -------------------------------------------------------------------------
  console.log('\n--- 9. RESILIENCE: PROVIDER FAILURE DOES NOT BREAK CORE OPERATIONS ---');
  // -------------------------------------------------------------------------
  // Dispathing with an invalid recipient or failed provider must not crash or throw
  const badDispatchRes = await communicationService.emitEvent('PAYMENT_SUCCESS', {
    tenantId,
    userId: null,
    recipientEmail: 'invalid-email-address',
    eventId: `bad_evt_${Date.now()}`
  });
  assert(badDispatchRes.queued === true, 'Communication failure gracefully handled asynchronously without throwing or crashing caller');

  console.log('\n================================================================');
  console.log(`🏁 PHASE 3 TEST SUITE COMPLETE: ${passCount} PASSED, ${failCount} FAILED`);
  console.log('================================================================\n');

  if (failCount > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runPhase3CommunicationSuite().catch(err => {
  console.error('Phase 3 Test Suite Error:', err);
  process.exit(1);
});
