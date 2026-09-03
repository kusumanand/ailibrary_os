require('dotenv').config({ path: __dirname + '/../.env' });
const pool = require('../db/pool');
const bcrypt = require('bcryptjs');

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

async function runPhase1Suite() {
  console.log('\n🔒 ================================================================');
  console.log('🔒 RUNNING PHASE 1 PRODUCTION REGISTRATION & AUTHENTICATION SUITE');
  console.log('🔒 ================================================================\n');

  // 0. Fetch the active demo tenant workspace
  const tenantRes = await pool.query(
    `SELECT t.id, t.subdomain, t.name FROM tenants t 
     JOIN users u ON u.tenant_id = t.id 
     WHERE u.email = 'member@demo-library.com' LIMIT 1`
  );
  assert(tenantRes.rows.length > 0, 'Active test tenant workspace available');
  const testTenant = tenantRes.rows[0];

  const uniqueSuffix = Date.now();
  const testEmail = `newuser_${uniqueSuffix}@example.com`;
  const testPhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;
  const testPassword = 'Password@12345';

  // -------------------------------------------------------------------------
  console.log('\n--- 1. NEW PAID MEMBER REGISTRATION & PENDING STATUS ---');
  // -------------------------------------------------------------------------
  const regRes = await request('/auth/register-member', {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Alex Newcomer',
      email: testEmail,
      phoneNumber: testPhone,
      password: testPassword,
      tenantId: testTenant.id,
      // Attempt frontend privilege escalation / tampering:
      role: 'super_admin',
      account_status: 'ACTIVE',
      is_active: true
    })
  });

  assert(regRes.status === 201, `Registration returned HTTP 201 Created (Got ${regRes.status})`);
  assert(regRes.data.success === true, 'Response contains success: true');
  assert(regRes.data.status === 'PENDING_PAYMENT', 'Response communicates status = PENDING_PAYMENT');
  assert(regRes.data.nextStep === 'PLAN_SELECTION', 'Response communicates nextStep = PLAN_SELECTION');
  assert(regRes.data.userId, 'Response provides valid userId');
  assert(!regRes.data.tokens, 'No active access/refresh tokens issued for pending user');

  const newUserId = regRes.data.userId;

  // DB Verification
  const dbUser = await pool.query(
    `SELECT id, email, role, is_active, account_status, password_hash FROM users WHERE id = $1`,
    [newUserId]
  );
  assert(dbUser.rows.length === 1, 'User record created in database');
  const uRow = dbUser.rows[0];
  assert(uRow.role === 'member', `Role is strictly server-controlled as 'member' (Attempted escalation ignored, Got '${uRow.role}')`);
  assert(uRow.account_status === 'PENDING_PAYMENT', `DB account_status is 'PENDING_PAYMENT' (Got '${uRow.account_status}')`);
  assert(uRow.is_active === false, 'DB is_active is false');
  assert(!uRow.password_hash.includes(testPassword), 'Password stored strictly as secure bcrypt hash, not plaintext');

  // -------------------------------------------------------------------------
  console.log('\n--- 2. INPUT VALIDATION & SECURITY SANITIZATION ---');
  // -------------------------------------------------------------------------
  // Missing password
  const missingPass = await request('/auth/register-member', {
    method: 'POST',
    body: JSON.stringify({ fullName: 'Missing Pass', email: `test_${Date.now()}@ex.com`, tenantId: testTenant.id })
  });
  assert(missingPass.status === 400, 'Rejects registration with missing password (400)');

  // Short password
  const shortPass = await request('/auth/register-member', {
    method: 'POST',
    body: JSON.stringify({ fullName: 'Short Pass', email: `test_${Date.now()}@ex.com`, password: '123', tenantId: testTenant.id })
  });
  assert(shortPass.status === 400, 'Rejects registration with short password < 6 chars (400)');

  // Invalid email format
  const badEmail = await request('/auth/register-member', {
    method: 'POST',
    body: JSON.stringify({ fullName: 'Bad Email', email: 'not-an-email', password: 'Password@123', tenantId: testTenant.id })
  });
  assert(badEmail.status === 400, 'Rejects registration with invalid email format (400)');

  // -------------------------------------------------------------------------
  console.log('\n--- 3. DUPLICATE ACCOUNT PROTECTION & RESUME FLOW ---');
  // -------------------------------------------------------------------------
  // Duplicate attempt on existing pending registration returns resumable userId
  const resumeRes = await request('/auth/register-member', {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Alex Newcomer',
      email: testEmail,
      phoneNumber: testPhone,
      password: testPassword,
      tenantId: testTenant.id
    })
  });
  assert(resumeRes.status === 201, 'Pending registration handles resumption cleanly (201)');
  assert(resumeRes.data.userId === newUserId, 'Resumed registration retains existing pending userId');

  // Duplicate email on existing ACTIVE member
  const activeMember = await pool.query(
    `SELECT email FROM users WHERE tenant_id = $1 AND is_active = true LIMIT 1`,
    [testTenant.id]
  );
  const existingActiveEmail = activeMember.rows[0]?.email || 'member@demo-library.com';

  const dupEmailRes = await request('/auth/register-member', {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Existing Member Copy',
      email: existingActiveEmail,
      password: 'Password@12345',
      tenantId: testTenant.id
    })
  });
  assert(dupEmailRes.status === 409, 'Rejects duplicate email for active member (409 Conflict)');

  // -------------------------------------------------------------------------
  console.log('\n--- 4. PENDING PAYMENT LOGIN BLOCK & RESUME REDIRECT ---');
  // -------------------------------------------------------------------------
  const pendingLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: testEmail, password: testPassword })
  });
  assert(pendingLogin.status === 403, 'Pending user login blocked with HTTP 403 Forbidden');
  assert(pendingLogin.data.code === 'ACCOUNT_PENDING_PAYMENT', 'Login returns code ACCOUNT_PENDING_PAYMENT');
  assert(pendingLogin.data.userId === newUserId, 'Login returns pending userId for onboarding resumption');

  // Wrong password on pending user returns 401
  const wrongPassLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: testEmail, password: 'WrongPassword' })
  });
  assert(wrongPassLogin.status === 401, 'Invalid password correctly rejected with 401');

  // -------------------------------------------------------------------------
  console.log('\n--- 5. FORGOT PASSWORD & CRYPTOGRAPHIC RESET TOKEN FLOW ---');
  // -------------------------------------------------------------------------
  const forgotRes = await request('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email: 'member@demo-library.com' })
  });
  assert(forgotRes.status === 200, 'Forgot password request succeeds (200)');
  assert(forgotRes.data.success === true, 'Forgot password response contains success: true');

  // Non-existent email still returns generic 200 to prevent user enumeration
  const forgotNonExistent = await request('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email: 'nobody_does_not_exist@example.com' })
  });
  assert(forgotNonExistent.status === 200, 'Non-existent email receives generic 200 (prevents enumeration)');

  // Fetch created token from DB to test reset
  const tokenQuery = await pool.query(
    `SELECT prt.token_hash, prt.expires_at, prt.used_at, u.email
     FROM password_reset_tokens prt
     JOIN users u ON u.id = prt.user_id
     WHERE u.email = 'member@demo-library.com'
     ORDER BY prt.created_at DESC LIMIT 1`
  );
  assert(tokenQuery.rows.length === 1, 'Password reset token securely recorded in DB');
  assert(tokenQuery.rows[0].used_at === null, 'Reset token is initially unused');

  // Generate a test token pair for execution
  const crypto = require('crypto');
  const rawTestToken = crypto.randomBytes(32).toString('hex');
  const rawTestTokenHash = crypto.createHash('sha256').update(rawTestToken).digest('hex');

  const memberUserRes = await pool.query(`SELECT id FROM users WHERE email = 'member@demo-library.com' AND is_active = true LIMIT 1`);
  const memberUserId = memberUserRes.rows[0].id;

  await pool.query(
    `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, NOW() + INTERVAL '1 hour')`,
    [memberUserId, rawTestTokenHash]
  );

  // Execute password reset
  const newMemberPassword = 'NewDemoPassword@2026';
  const resetRes = await request('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token: rawTestToken, password: newMemberPassword })
  });
  assert(resetRes.status === 200, 'Password reset successfully executed (200)');
  assert(resetRes.data.success === true, 'Reset response contains success: true');

  // Verify token is now marked as used
  const usedCheck = await pool.query(`SELECT used_at FROM password_reset_tokens WHERE token_hash = $1`, [rawTestTokenHash]);
  assert(usedCheck.rows[0].used_at !== null, 'Token marked as used in DB');

  // Verify single-use: Reusing the same token fails
  const reuseRes = await request('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token: rawTestToken, password: 'AnotherPassword@123' })
  });
  assert(reuseRes.status === 400, 'Reused password reset token is rejected (400)');

  // Verify login with new password
  const newPassLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'member@demo-library.com', password: newMemberPassword })
  });
  assert(newPassLogin.status === 200, 'Login succeeds with new reset password');
  assert(newPassLogin.data.tokens?.accessToken, 'Access token issued after password reset login');

  // Restore original demo password for regression integrity
  const origHash = await bcrypt.hash('Demo@12345', 10);
  await pool.query(`UPDATE users SET password_hash = $1 WHERE email = 'member@demo-library.com'`, [origHash]);

  // -------------------------------------------------------------------------
  console.log('\n--- 6. REGRESSION VERIFICATION: ALL 6 ROLES LOGIN & RBAC ---');
  // -------------------------------------------------------------------------
  const rolesToTest = [
    { role: 'super_admin', email: 'super_admin@demo-library.com' },
    { role: 'tenant_admin', email: 'admin.standard@demo-library.com' },
    { role: 'librarian', email: 'librarian@demo-library.com' },
    { role: 'assistant_librarian', email: 'assistant@demo-library.com' },
    { role: 'member', email: 'member@demo-library.com' },
    { role: 'guest', email: 'guest@demo-library.com' }
  ];

  for (const r of rolesToTest) {
    const roleLogin = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: r.email, password: 'Demo@12345' })
    });
    assert(roleLogin.status === 200, `Role '${r.role}' (${r.email}) logins successfully (200)`);
    assert(roleLogin.data.user?.role === r.role, `Role payload matches '${r.role}'`);
    assert(roleLogin.data.tokens?.accessToken, `Access token generated for '${r.role}'`);
  }

  // -------------------------------------------------------------------------
  console.log('\n--- 7. AUDIT TRAIL LOGGING VERIFICATION ---');
  // -------------------------------------------------------------------------
  const auditCheck = await pool.query(
    `SELECT action, resource_type, details FROM audit_logs 
     WHERE action IN ('REGISTRATION_CREATED', 'REGISTRATION_DUPLICATE_ATTEMPT', 'FORGOT_PASSWORD_REQUESTED', 'PASSWORD_RESET_SUCCESS')
     ORDER BY timestamp DESC LIMIT 10`
  );
  assert(auditCheck.rows.length >= 4, 'Audit logs recorded for registration and password lifecycle events');
  const loggedActions = auditCheck.rows.map(r => r.action);
  assert(loggedActions.includes('REGISTRATION_CREATED'), 'Audit log includes REGISTRATION_CREATED');
  assert(loggedActions.includes('REGISTRATION_DUPLICATE_ATTEMPT'), 'Audit log includes REGISTRATION_DUPLICATE_ATTEMPT');
  assert(loggedActions.includes('FORGOT_PASSWORD_REQUESTED'), 'Audit log includes FORGOT_PASSWORD_REQUESTED');
  assert(loggedActions.includes('PASSWORD_RESET_SUCCESS'), 'Audit log includes PASSWORD_RESET_SUCCESS');

  // Clean up scratch user created in test
  await pool.query(`DELETE FROM users WHERE id = $1`, [newUserId]);

  console.log('\n================================================================');
  console.log(`🏁 PHASE 1 TEST SUITE COMPLETE: ${passCount} PASSED, ${failCount} FAILED`);
  console.log('================================================================\n');

  if (failCount > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runPhase1Suite().catch(err => {
  console.error('Test Suite Crashed:', err);
  process.exit(1);
});
