const { TestSuite, apiRequest, loginUser, assert, assertEqual, assertStatus, queryDB } = require('./test_helpers');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const suite = new TestSuite('09. Multi-Account Authentication & Resolution');

let tenant1Id = null;
let tenant2Id = null;
let sharedEmail = null;
let memberUser = null;
let tenantAdminUser = null;
const memberPassword = 'MemberPassword@123';
const adminOriginalPassword = 'AdminOriginal@123';
const adminNewPassword = 'AdminNewPassword@456';

suite.test('Setup: Create two tenants with shared email address across Member and Tenant Admin', async () => {
  const timestamp = Date.now();
  sharedEmail = `shared.user.${timestamp}@test-library.com`;

  // 1. Create Tenant 1 (Member's Tenant)
  const t1Res = await queryDB(
    `INSERT INTO tenants (name, subdomain, subscription_tier, is_active)
     VALUES ($1, $2, 'standard', true)
     RETURNING id, name, subdomain`,
    [`Tenant One ${timestamp}`, `t1-${timestamp}`]
  );
  tenant1Id = t1Res.rows[0].id;

  const b1Res = await queryDB(
    `INSERT INTO branches (tenant_id, name, code)
     VALUES ($1, 'T1 Main', 'T1M')
     RETURNING id`,
    [tenant1Id]
  );

  const memberHash = await bcrypt.hash(memberPassword, 10);
  const mRes = await queryDB(
    `INSERT INTO users (tenant_id, branch_id, email, password_hash, full_name, role, is_active, account_status)
     VALUES ($1, $2, $3, $4, 'Member User One', 'member', true, 'ACTIVE')
     RETURNING id, tenant_id, email, role, full_name`,
    [tenant1Id, b1Res.rows[0].id, sharedEmail, memberHash]
  );
  memberUser = mRes.rows[0];

  // 2. Create Tenant 2 (Tenant Admin's Tenant)
  const t2Res = await queryDB(
    `INSERT INTO tenants (name, subdomain, subscription_tier, is_active)
     VALUES ($1, $2, 'premium', true)
     RETURNING id, name, subdomain`,
    [`Tenant Two ${timestamp}`, `t2-${timestamp}`]
  );
  tenant2Id = t2Res.rows[0].id;

  const b2Res = await queryDB(
    `INSERT INTO branches (tenant_id, name, code)
     VALUES ($1, 'T2 Main', 'T2M')
     RETURNING id`,
    [tenant2Id]
  );

  const adminHash = await bcrypt.hash(adminOriginalPassword, 10);
  const aRes = await queryDB(
    `INSERT INTO users (tenant_id, branch_id, email, password_hash, full_name, role, is_active, account_status)
     VALUES ($1, $2, $3, $4, 'Admin User Two', 'tenant_admin', true, 'ACTIVE')
     RETURNING id, tenant_id, email, role, full_name`,
    [tenant2Id, b2Res.rows[0].id, sharedEmail, adminHash]
  );
  tenantAdminUser = aRes.rows[0];

  assert(memberUser.id && tenantAdminUser.id, 'Users setup failed');
});

// Test A — Tenant Admin Authentication
suite.test('Test A — Tenant Admin email + password -> Authenticates as Tenant Admin', async () => {
  const res = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email: sharedEmail, password: adminOriginalPassword }
  });

  assertStatus(res, 200);
  assertEqual(res.body.user.role, 'tenant_admin');
  assertEqual(res.body.user.id, tenantAdminUser.id);
  assertEqual(res.body.user.tenant_id, tenant2Id);
  assertEqual(res.body.user.email, sharedEmail);
});

// Test B — Member Authentication
suite.test('Test B — Member email + password -> Authenticates as Member account', async () => {
  const res = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email: sharedEmail, password: memberPassword }
  });

  assertStatus(res, 200);
  assertEqual(res.body.user.role, 'member');
  assertEqual(res.body.user.id, memberUser.id);
  assertEqual(res.body.user.tenant_id, tenant1Id);
  assertEqual(res.body.user.email, sharedEmail);
});

// Test C — Duplicate Email Scenario with same password
suite.test('Test C — Duplicate email scenario with identical password resolves deterministically to Tenant Admin', async () => {
  // Set both accounts to identical password
  const sameHash = await bcrypt.hash('SamePassword@123', 10);
  await queryDB('UPDATE users SET password_hash = $1 WHERE email = $2', [sameHash, sharedEmail]);

  const res = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email: sharedEmail, password: 'SamePassword@123' }
  });

  assertStatus(res, 200);
  assertEqual(res.body.user.role, 'tenant_admin');
  assertEqual(res.body.user.id, tenantAdminUser.id);
  assertEqual(res.body.user.tenant_id, tenant2Id);
});

// Test D — Forgot Password Flow for Tenant Admin
suite.test('Test D — Forgot Password targets Tenant Admin and allows login with new password', async () => {
  // Request password reset for sharedEmail
  const forgotRes = await apiRequest('/api/auth/forgot-password', {
    method: 'POST',
    body: { email: sharedEmail }
  });
  assertStatus(forgotRes, 200);

  // Retrieve the generated token from database
  const tokenRes = await queryDB(
    `SELECT token_hash, user_id, expires_at FROM password_reset_tokens WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`,
    [tenantAdminUser.id]
  );
  assert(tokenRes.rows.length > 0, 'Password reset token not found for Tenant Admin');
  assertEqual(tokenRes.rows[0].user_id, tenantAdminUser.id);

  // Generate a known token and insert for testing reset-password endpoint
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = new Date(Date.now() + 3600000);

  await queryDB(
    `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [tenantAdminUser.id, tokenHash, expiresAt]
  );

  // Perform Reset Password with new password
  const resetRes = await apiRequest('/api/auth/reset-password', {
    method: 'POST',
    body: { token: rawToken, password: adminNewPassword }
  });
  assertStatus(resetRes, 200);

  // Verify login with new password authenticates as Tenant Admin
  const newLoginRes = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email: sharedEmail, password: adminNewPassword }
  });
  assertStatus(newLoginRes, 200);
  assertEqual(newLoginRes.body.user.role, 'tenant_admin');
  assertEqual(newLoginRes.body.user.id, tenantAdminUser.id);
  assertEqual(newLoginRes.body.user.tenant_id, tenant2Id);

  // Check /api/auth/me returns authenticated identity
  const meRes = await apiRequest('/api/auth/me', {
    headers: { Authorization: `Bearer ${newLoginRes.body.tokens.accessToken}` }
  });
  assertStatus(meRes, 200);
  assertEqual(meRes.body.role, 'tenant_admin');
  assertEqual(meRes.body.id, tenantAdminUser.id);
  assertEqual(meRes.body.tenantId, tenant2Id);
});

// Test E — Old Password Rejection
suite.test('Test E — Tenant Admin old password rejected', async () => {
  const oldLoginRes = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email: sharedEmail, password: adminOriginalPassword }
  });
  assertStatus(oldLoginRes, 401);
});

// Test F — Member Isolation & Escalation Prevention
suite.test('Test F — Member credentials cannot access Tenant Admin data or switch tenant', async () => {
  // Reset member to memberPassword
  const mHash = await bcrypt.hash(memberPassword, 10);
  await queryDB('UPDATE users SET password_hash = $1 WHERE id = $2', [mHash, memberUser.id]);

  const pureMemberLogin = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email: sharedEmail, password: memberPassword }
  });
  assertStatus(pureMemberLogin, 200);
  assertEqual(pureMemberLogin.body.user.role, 'member');
  assertEqual(pureMemberLogin.body.user.tenant_id, tenant1Id);

  // Attempt to access admin-only endpoint with member token
  const adminEndpointRes = await apiRequest('/api/staff', {
    headers: {
      Authorization: `Bearer ${pureMemberLogin.body.tokens.accessToken}`,
      'X-Tenant-Id': tenant1Id
    }
  });
  assertStatus(adminEndpointRes, 403);
});

suite.test('Teardown: Clean up test accounts and tenants', async () => {
  await queryDB('DELETE FROM users WHERE email = $1', [sharedEmail]);
  if (tenant1Id) await queryDB('DELETE FROM tenants WHERE id = $1', [tenant1Id]);
  if (tenant2Id) await queryDB('DELETE FROM tenants WHERE id = $1', [tenant2Id]);
});

if (require.main === module) {
  suite.run();
}

module.exports = suite;
