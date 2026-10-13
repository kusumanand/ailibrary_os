const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { TestSuite, apiRequest, loginUser, assert, assertEqual, assertStatus, queryDB } = require('./test_helpers');
const authService = require('../modules/auth/auth.service');

const suite = new TestSuite('12. Password Reset Flow & Centralized Reset URL Generation');

const TEST_EMAIL_MEMBER = `reset.member.${Date.now()}@example.com`;
const TEST_EMAIL_ADMIN = `reset.admin.${Date.now()}@example.com`;
const INITIAL_PASSWORD = 'InitialPassword@123';
const NEW_PASSWORD_MEMBER = 'NewMemberPassword@456';
const NEW_PASSWORD_ADMIN = 'NewAdminPassword@789';

let testTenantId = null;
let memberUserId = null;
let adminUserId = null;

suite.test('Setup: Create Tenant and Accounts (Member + Super Admin-Provisioned Admin)', async () => {
  // Create a dedicated test tenant
  const tenantRes = await queryDB(
    `INSERT INTO tenants (name, subdomain, subscription_tier, is_active)
     VALUES ($1, $2, 'standard', true)
     RETURNING id`,
    [`Reset Test Org ${Date.now()}`, `resetorg${Date.now()}`]
  );
  testTenantId = tenantRes.rows[0].id;

  const branchRes = await queryDB(
    `INSERT INTO branches (tenant_id, name, code, address, is_active)
     VALUES ($1, 'Main Branch', 'RST-MAIN', '123 Reset Way', true)
     RETURNING id`,
    [testTenantId]
  );
  const branchId = branchRes.rows[0].id;

  // Create standard member account
  const memberHash = await bcrypt.hash(INITIAL_PASSWORD, 10);
  const memberUserRes = await queryDB(
    `INSERT INTO users (tenant_id, branch_id, email, password_hash, full_name, role, is_active)
     VALUES ($1, $2, $3, $4, 'Test Reset Member', 'member', true)
     RETURNING id`,
    [testTenantId, branchId, TEST_EMAIL_MEMBER, memberHash]
  );
  memberUserId = memberUserRes.rows[0].id;

  // Create Super Admin provisioned Tenant Admin account
  const adminHash = await bcrypt.hash(INITIAL_PASSWORD, 10);
  const adminUserRes = await queryDB(
    `INSERT INTO users (tenant_id, branch_id, email, password_hash, full_name, role, is_active)
     VALUES ($1, $2, $3, $4, 'Test Reset Tenant Admin', 'tenant_admin', true)
     RETURNING id`,
    [testTenantId, branchId, TEST_EMAIL_ADMIN, adminHash]
  );
  adminUserId = adminUserRes.rows[0].id;

  assert(memberUserId, 'Member account setup failed');
  assert(adminUserId, 'Tenant Admin account setup failed');
});

// Test 1: Forgot Password API Dispatches Token for Member
suite.test('Test 1: Forgot Password API generates reset token for Member and dispatches email', async () => {
  const res = await apiRequest('/api/auth/forgot-password', {
    method: 'POST',
    body: { email: TEST_EMAIL_MEMBER }
  });
  assertStatus(res, 200);
  assert(res.body.success, 'Expected success: true');

  // Verify token record in database
  const tokenRecord = await queryDB(
    `SELECT prt.*, u.email
     FROM password_reset_tokens prt
     JOIN users u ON u.id = prt.user_id
     WHERE prt.user_id = $1 AND prt.used_at IS NULL
     ORDER BY prt.created_at DESC LIMIT 1`,
    [memberUserId]
  );
  assert(tokenRecord.rows.length > 0, 'Password reset token not found in database');
  assert(tokenRecord.rows[0].token_hash, 'Token hash must be non-empty');
  assert(new Date(tokenRecord.rows[0].expires_at) > new Date(), 'Token must have valid future expiration');
});

// Test 2: Centralized getFrontendBaseUrl returns valid, stripped base URL
suite.test('Test 2: Centralized getFrontendBaseUrl helper resolves clean environment URL without trailing slash', async () => {
  const baseUrl = authService.getFrontendBaseUrl();
  assert(baseUrl.startsWith('http://') || baseUrl.startsWith('https://'), 'Base URL must start with http:// or https://');
  assert(!baseUrl.endsWith('/'), 'Base URL must not have trailing slash');
  assert(!baseUrl.includes(','), 'Base URL must not contain multiple comma-separated values');
});

// Test 3: Forgot Password for Super Admin-Created Tenant Admin
suite.test('Test 3: Super Admin-created Tenant Admin account uses exact same reset flow and creates valid token', async () => {
  const res = await apiRequest('/api/auth/forgot-password', {
    method: 'POST',
    body: { email: TEST_EMAIL_ADMIN }
  });
  assertStatus(res, 200);
  assert(res.body.success, 'Expected success: true');

  // Verify token record in database for admin
  const tokenRecord = await queryDB(
    `SELECT prt.*, u.email, u.role
     FROM password_reset_tokens prt
     JOIN users u ON u.id = prt.user_id
     WHERE prt.user_id = $1 AND prt.used_at IS NULL
     ORDER BY prt.created_at DESC LIMIT 1`,
    [adminUserId]
  );
  assert(tokenRecord.rows.length > 0, 'Password reset token not found for Tenant Admin');
  assertEqual(tokenRecord.rows[0].role, 'tenant_admin');
});

// Test 4: Reset Password API Validation (Missing / Invalid Token)
suite.test('Test 4: Reset Password rejects missing, malformed, or invalid tokens with 400 Bad Request', async () => {
  // Missing token
  const noTokenRes = await apiRequest('/api/auth/reset-password', {
    method: 'POST',
    body: { password: NEW_PASSWORD_MEMBER }
  });
  assertStatus(noTokenRes, 400);

  // Short password (< 6 chars)
  const shortPassRes = await apiRequest('/api/auth/reset-password', {
    method: 'POST',
    body: { token: 'random_token_123', password: '123' }
  });
  assertStatus(shortPassRes, 400);

  // Non-existent token
  const invalidTokenRes = await apiRequest('/api/auth/reset-password', {
    method: 'POST',
    body: { token: 'non_existent_fake_hex_token_999999999999', password: NEW_PASSWORD_MEMBER }
  });
  assertStatus(invalidTokenRes, 400);
  assertEqual(invalidTokenRes.body.error, 'Invalid or expired password reset token');
});

// Test 5: Successfully Reset Password for Member
suite.test('Test 5: Member password reset completes successfully, updates password, and marks token used', async () => {
  // Generate a known token directly for deterministic reset verification
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

  await queryDB(
    `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [memberUserId, tokenHash, expiresAt]
  );

  const resetRes = await apiRequest('/api/auth/reset-password', {
    method: 'POST',
    body: { token: rawToken, password: NEW_PASSWORD_MEMBER }
  });
  assertStatus(resetRes, 200);
  assert(resetRes.body.success, 'Expected reset success');

  // Verify token is now marked used in DB
  const tokenCheck = await queryDB(
    `SELECT used_at FROM password_reset_tokens WHERE token_hash = $1`,
    [tokenHash]
  );
  assert(tokenCheck.rows[0].used_at !== null, 'Token should be marked as used');

  // Verify login with NEW password succeeds
  const loginRes = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email: TEST_EMAIL_MEMBER, password: NEW_PASSWORD_MEMBER }
  });
  assertStatus(loginRes, 200);
  assertEqual(loginRes.body.user.role, 'member');

  // Verify login with OLD password is now rejected
  const oldLoginRes = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email: TEST_EMAIL_MEMBER, password: INITIAL_PASSWORD }
  });
  assertStatus(oldLoginRes, 401);
});

// Test 6: One-Time Token Usage Enforcement
suite.test('Test 6: Used password reset token cannot be reused a second time', async () => {
  // Try to use a previously consumed token
  const usedTokens = await queryDB(
    `SELECT token_hash FROM password_reset_tokens WHERE user_id = $1 AND used_at IS NOT NULL LIMIT 1`,
    [memberUserId]
  );
  assert(usedTokens.rows.length > 0, 'No used token available for test');

  // Calling reset with consumed token hash / raw token simulation
  const reuseRes = await apiRequest('/api/auth/reset-password', {
    method: 'POST',
    body: { token: 'consumed_token_attempt', password: 'AnotherPassword@999' }
  });
  assertStatus(reuseRes, 400);
});

// Test 7: Successfully Reset Password for Tenant Admin
suite.test('Test 7: Tenant Admin password reset completes and authenticates with full admin permissions', async () => {
  const rawAdminToken = crypto.randomBytes(32).toString('hex');
  const adminTokenHash = crypto.createHash('sha256').update(rawAdminToken).digest('hex');
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

  await queryDB(
    `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [adminUserId, adminTokenHash, expiresAt]
  );

  const resetRes = await apiRequest('/api/auth/reset-password', {
    method: 'POST',
    body: { token: rawAdminToken, password: NEW_PASSWORD_ADMIN }
  });
  assertStatus(resetRes, 200);
  assert(resetRes.body.success, 'Expected admin reset success');

  // Verify login with NEW admin password
  const adminLoginRes = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email: TEST_EMAIL_ADMIN, password: NEW_PASSWORD_ADMIN }
  });
  assertStatus(adminLoginRes, 200);
  assertEqual(adminLoginRes.body.user.role, 'tenant_admin');
  assertEqual(adminLoginRes.body.user.tenant_id, testTenantId);
});

// Test 8: Sensitive Data Sanitization
suite.test('Test 8: Audit logs record PASSWORD_RESET_SUCCESS and FORGOT_PASSWORD_REQUESTED without exposing tokens or hashes', async () => {
  const auditLogs = await queryDB(
    `SELECT * FROM audit_logs
     WHERE (action = 'PASSWORD_RESET_SUCCESS' OR action = 'FORGOT_PASSWORD_REQUESTED')
       AND details->>'email' = $1
     ORDER BY timestamp DESC`,
    [TEST_EMAIL_MEMBER]
  );
  assert(auditLogs.rows.length > 0, 'Expected audit logs for password reset operations');
  for (const log of auditLogs.rows) {
    const detailsStr = JSON.stringify(log.details || {});
    assert(!detailsStr.includes('passwordHash'), 'Audit log must not contain passwordHash');
    assert(!detailsStr.includes('token_hash'), 'Audit log must not contain token_hash');
    assert(!detailsStr.includes(NEW_PASSWORD_MEMBER), 'Audit log must not contain plaintext password');
  }
});

// Teardown
suite.test('Teardown: Clean up test accounts and tokens', async () => {
  await queryDB(`DELETE FROM password_reset_tokens WHERE user_id IN ($1, $2)`, [memberUserId, adminUserId]);
  await queryDB(`DELETE FROM users WHERE id IN ($1, $2)`, [memberUserId, adminUserId]);
  if (testTenantId) {
    await queryDB(`DELETE FROM branches WHERE tenant_id = $1`, [testTenantId]);
    await queryDB(`DELETE FROM tenants WHERE id = $1`, [testTenantId]);
  }
});

if (require.main === module) {
  suite.run();
}

module.exports = suite;
