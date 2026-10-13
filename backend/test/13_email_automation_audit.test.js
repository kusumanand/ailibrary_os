
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { TestSuite, apiRequest, loginUser, assert, assertEqual, assertStatus, queryDB } = require('./test_helpers');
const communicationService = require('../services/communicationService');
const emailService = require('../services/email.service');
const membersRepository = require('../modules/members/members.repository');

const suite = new TestSuite('13. Email Automation Engine & Deleted Account Isolation Audit');

const TEST_EMAIL_ACTIVE = `audit.active.${Date.now()}@example.com`;
const TEST_EMAIL_DELETED = `audit.deleted.${Date.now()}@example.com`;
const REAL_FORMAT_EMAIL = `real.user.${Date.now()}@gmail.com`;

let testTenantId = null;
let activeMemberId = null;
let deletedMemberId = null;
let tenantAdminAuth = null;

suite.test('Setup: Create Test Tenant and Accounts (Active + Soon-to-be-deleted Member)', async () => {
  tenantAdminAuth = await loginUser('admin.standard@demo-library.com');
  assert(tenantAdminAuth.accessToken, 'Tenant admin login failed');

  const tenantRes = await queryDB(
    `INSERT INTO tenants (name, subdomain, subscription_tier, is_active)
     VALUES ($1, $2, 'standard', true)
     RETURNING id`,
    [`Email Audit Org ${Date.now()}`, `emailorg${Date.now()}`]
  );
  testTenantId = tenantRes.rows[0].id;

  const branchRes = await queryDB(
    `INSERT INTO branches (tenant_id, name, code, address, is_active)
     VALUES ($1, 'Main Branch', 'EML-MAIN', '456 Audit Blvd', true)
     RETURNING id`,
    [testTenantId]
  );
  const branchId = branchRes.rows[0].id;

  const passHash = await bcrypt.hash('TestPassword@123', 10);

  // Active Member
  const activeRes = await queryDB(
    `INSERT INTO users (tenant_id, branch_id, email, password_hash, full_name, role, is_active)
     VALUES ($1, $2, $3, $4, 'Active Audit Member', 'member', true)
     RETURNING id`,
    [testTenantId, branchId, TEST_EMAIL_ACTIVE, passHash]
  );
  activeMemberId = activeRes.rows[0].id;

  // Member to be deleted/deactivated
  const deletedRes = await queryDB(
    `INSERT INTO users (tenant_id, branch_id, email, password_hash, full_name, role, is_active)
     VALUES ($1, $2, $3, $4, 'To Be Deleted Member', 'member', true)
     RETURNING id`,
    [testTenantId, branchId, TEST_EMAIL_DELETED, passHash]
  );
  deletedMemberId = deletedRes.rows[0].id;

  assert(activeMemberId, 'Active member creation failed');
  assert(deletedMemberId, 'Deleted member creation failed');
});

// Test 1: Demo / Test Recipient Isolation
suite.test('Test 1: Synthetic and demo recipients are safely isolated in sandbox mode without hitting live SMTP', async () => {
  const sendRes = await emailService.sendEmail({
    to: 'member@demo-library.com',
    subject: 'Sandbox Isolation Test',
    html: '<p>Demo isolation check</p>',
    metadata: { eventName: 'DEMO_ISOLATION_CHECK', tenantId: testTenantId, userId: activeMemberId }
  });

  assert(sendRes.success, 'Expected sandbox send success');
  assert(sendRes.sandbox, 'Expected sandbox mode to be true for demo recipient');
  assert(sendRes.messageId.startsWith('msg_sandbox_'), 'Message ID should follow sandbox pattern');
});

// Test 2: Account Deactivation Cleans Reset Tokens and Revokes Tokens
suite.test('Test 2: Deactivating a member invalidates password reset tokens and pending notifications', async () => {
  // Create a pending password reset token for the member before deactivation
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

  await queryDB(
    `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [deletedMemberId, tokenHash, expiresAt]
  );

  // Deactivate the member directly
  const deactivated = await membersRepository.deactivateMember(testTenantId, deletedMemberId);
  assert(deactivated, 'Deactivate repository call succeeded');

  // Verify DB level deactivation
  const userCheck = await queryDB(`SELECT is_active FROM users WHERE id = $1`, [deletedMemberId]);
  assertEqual(userCheck.rows[0].is_active, false);

  // Verify password reset tokens were wiped for the deactivated user
  const tokenCheck = await queryDB(`SELECT * FROM password_reset_tokens WHERE user_id = $1`, [deletedMemberId]);
  assertEqual(tokenCheck.rows.length, 0);
});

// Test 3: Deleted / Inactive User Communication is Completely Suppressed
suite.test('Test 3: CommunicationService suppresses all automated emails and notifications for inactive/deleted users', async () => {
  const result = await communicationService.emitEvent('BOOK_ISSUED', {
    tenantId: testTenantId,
    userId: deletedMemberId,
    sync: true,
    variables: {
      book_title: 'Automated Test Book',
      due_date: '2026-10-15'
    }
  });

  // The dispatch should have been skipped/suppressed
  assert(result.results.email.skipped, 'Email dispatch must be skipped for deactivated user');
  assertEqual(result.results.email.reason, 'user_inactive_or_deleted');
});

// Test 4: Suppress Email by Recipient Address if Account is Inactive
suite.test('Test 4: CommunicationService suppresses emails by recipient address when matching user is deactivated', async () => {
  const result = await communicationService.emitEvent('BOOK_OVERDUE', {
    tenantId: testTenantId,
    recipientEmail: TEST_EMAIL_DELETED,
    sync: true,
    variables: {
      book_title: 'Overdue Clean Architecture',
      due_date: '2026-09-01'
    }
  });

  assert(result.results.email.skipped, 'Email dispatch must be skipped for deactivated email');
  assertEqual(result.results.email.reason, 'recipient_email_deactivated');
});

// Test 5: Active Users Receive Legitimate Communications
suite.test('Test 5: Active users receive legitimate communications without disruption', async () => {
  const result = await communicationService.emitEvent('BOOK_ISSUED', {
    tenantId: testTenantId,
    userId: activeMemberId,
    sync: true,
    variables: {
      book_title: 'The Pragmatic Programmer',
      due_date: '2026-10-20'
    }
  });

  assert(result.results.email.success, 'Expected successful email dispatch for active member');
});

// Test 6: Forgot Password Generates Exactly One Reset Email
suite.test('Test 6: Forgot password for active user generates exactly one token and dispatches email', async () => {
  const res = await apiRequest('/api/auth/forgot-password', {
    method: 'POST',
    body: { email: TEST_EMAIL_ACTIVE }
  });
  assertStatus(res, 200);

  const tokens = await queryDB(
    `SELECT * FROM password_reset_tokens WHERE user_id = $1 AND used_at IS NULL`,
    [activeMemberId]
  );
  assertEqual(tokens.rows.length, 1);
});

// Test 7: Suspended Tenant Suppresses All Sub-Account Communications
suite.test('Test 7: Suspended tenant suppresses outbound communications for all users under that tenant', async () => {
  // Suspend the test tenant
  await queryDB(`UPDATE tenants SET is_active = false WHERE id = $1`, [testTenantId]);

  const result = await communicationService.emitEvent('RESERVATION_READY', {
    tenantId: testTenantId,
    userId: activeMemberId,
    sync: true,
    variables: {
      book_title: 'Refactoring'
    }
  });

  assert(result.results.email.skipped, 'Email dispatch must be skipped when tenant is suspended');
  assertEqual(result.results.email.reason, 'tenant_suspended');

  // Reactivate tenant for subsequent tests
  await queryDB(`UPDATE tenants SET is_active = true WHERE id = $1`, [testTenantId]);
});

// Test 8: Cross-Tenant Isolation Blocks Outbound Emails
suite.test('Test 8: Cross-tenant isolation blocks sending email to user using another tenant context', async () => {
  const otherTenantRes = await queryDB(
    `INSERT INTO tenants (name, subdomain, subscription_tier, is_active)
     VALUES ($1, $2, 'standard', true)
     RETURNING id`,
    [`Other Org ${Date.now()}`, `otherorg${Date.now()}`]
  );
  const otherTenantId = otherTenantRes.rows[0].id;

  // Attempt to dispatch an event specifying otherTenantId but with activeMemberId (which belongs to testTenantId)
  const result = await communicationService.emitEvent('BOOK_ISSUED', {
    tenantId: otherTenantId,
    userId: activeMemberId,
    sync: true,
    variables: {
      book_title: 'Cross Tenant Security Check'
    }
  });

  assert(result.results.email.skipped, 'Cross-tenant dispatch must be suppressed');
  assertEqual(result.results.email.reason, 'cross_tenant_mismatch');

  await queryDB(`DELETE FROM tenants WHERE id = $1`, [otherTenantId]);
});

// Test 9: Standardized [LIBRARICORE] Subject Lines
suite.test('Test 9: All default communication templates enforce standardized [LIBRARICORE] subject lines', async () => {
  const { DEFAULT_TEMPLATES } = require('../services/notificationTemplates');
  for (const [eventName, tpl] of Object.entries(DEFAULT_TEMPLATES)) {
    if (tpl.email && tpl.email.subject) {
      assert(
        tpl.email.subject.startsWith('[LIBRARICORE]'),
        `Template for ${eventName} email subject '${tpl.email.subject}' must start with [LIBRARICORE]`
      );
    }
  }
});

// Test 10: Event Deduplication Prevents Duplicate Dispatches
suite.test('Test 10: Event deduplication with unique eventId prevents repeated email sending', async () => {
  const dedupeEventId = `evt_dedupe_test_${Date.now()}`;

  const firstDispatch = await communicationService.emitEvent('BOOK_ISSUED', {
    tenantId: testTenantId,
    userId: activeMemberId,
    eventId: dedupeEventId,
    sync: true,
    variables: {
      book_title: 'Idempotency in Action'
    }
  });

  assert(firstDispatch.results.email.success, 'First event dispatch should succeed');

  const secondDispatch = await communicationService.emitEvent('BOOK_ISSUED', {
    tenantId: testTenantId,
    userId: activeMemberId,
    eventId: dedupeEventId,
    sync: true,
    variables: {
      book_title: 'Idempotency in Action'
    }
  });

  assert(secondDispatch.results.email.skipped, 'Second event with same eventId must be skipped');
  assertEqual(secondDispatch.results.email.reason, 'duplicate_event');
});

// Teardown
suite.test('Teardown: Clean up test accounts and records', async () => {
  await queryDB(`DELETE FROM password_reset_tokens WHERE user_id IN ($1, $2)`, [activeMemberId, deletedMemberId]);
  await queryDB(`DELETE FROM communication_logs WHERE tenant_id = $1`, [testTenantId]);
  await queryDB(`DELETE FROM users WHERE id IN ($1, $2)`, [activeMemberId, deletedMemberId]);
  if (testTenantId) {
    await queryDB(`DELETE FROM branches WHERE tenant_id = $1`, [testTenantId]);
    await queryDB(`DELETE FROM tenants WHERE id = $1`, [testTenantId]);
  }
});

if (require.main === module) {
  suite.run();
}

module.exports = suite;
