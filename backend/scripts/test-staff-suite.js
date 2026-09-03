// Automated Verification Test Suite for Staff & Team Access Management Module
// Run with: node backend/scripts/test-staff-suite.js

require('dotenv').config({ path: __dirname + '/../.env' });
const http = require('http');

const API_BASE = 'http://127.0.0.1:5000/api';

function request(method, path, payload, token, headers = {}) {
  return new Promise((resolve, reject) => {
    const dataStr = payload ? JSON.stringify(payload) : '';
    const reqHeaders = {
      'Content-Type': 'application/json',
      ...headers
    };
    if (dataStr) reqHeaders['Content-Length'] = Buffer.byteLength(dataStr);
    if (token) reqHeaders['Authorization'] = `Bearer ${token}`;

    const req = http.request(`${API_BASE}${path}`, { method, headers: reqHeaders }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        let body = null;
        if (data) {
          try { body = JSON.parse(data); } catch (e) { body = data; }
        }
        resolve({ status: res.statusCode, body });
      });
    });
    req.on('error', reject);
    if (dataStr) req.write(dataStr);
    req.end();
  });
}

async function runStaffSuite() {
  console.log('🛡️ Starting Staff & Team Access Management Verification Suite...\n');

  let passCount = 0;
  let failCount = 0;

  function assert(name, condition) {
    if (condition) {
      passCount++;
      console.log(`  ✅ [PASS] ${name}`);
    } else {
      failCount++;
      console.error(`  ❌ [FAIL] ${name}`);
    }
  }

  try {
    // 1. Tenant Admin Login
    const adminLogin = await request('POST', '/auth/login', { email: 'admin.basic@demo-library.com', password: 'Demo@12345' });
    const adminToken = adminLogin.body?.tokens?.accessToken || adminLogin.body?.token;
    assert('Test 1: Tenant Admin Login', adminLogin.status === 200 && Boolean(adminToken));

    // 2. Fetch Staff Dashboard Metrics
    const statsRes = await request('GET', '/staff/dashboard', null, adminToken);
    assert('Test 2: Staff Dashboard Aggregated Metrics', statsRes.status === 200 && typeof statsRes.body?.totalStaff === 'number');

    // 3. Invite New Staff Member
    const inviteEmail = `invited.staff.${Date.now()}@demo.com`;
    const inviteRes = await request('POST', '/staff/invite', {
      name: 'Anita Roy Invited Staff',
      email: inviteEmail,
      role: 'librarian'
    }, adminToken);
    const inviteId = inviteRes.body?.id;
    assert('Test 3: Invite Staff Member with Token Generation', inviteRes.status === 201 && Boolean(inviteId) && Boolean(inviteRes.body?.token));

    // 4. Direct Create Staff Account
    const staffEmail = `direct.staff.${Date.now()}@demo.com`;
    const createRes = await request('POST', '/staff', {
      name: 'Vikram Singh Staff',
      email: staffEmail,
      password: 'StaffPassword@123',
      role: 'assistant_librarian'
    }, adminToken);
    const staffId = createRes.body?.id;
    assert('Test 4: Direct Create Staff Account', createRes.status === 201 && Boolean(staffId) && createRes.body?.role === 'assistant_librarian');

    // 5. Privilege Escalation Protection (Tenant Admin cannot create super_admin)
    const escalateRes = await request('POST', '/staff', {
      name: 'Hacker Admin',
      email: `hacker.${Date.now()}@demo.com`,
      password: 'HackerPassword@123',
      role: 'super_admin'
    }, adminToken);
    assert('Test 5: Privilege Escalation Protection (400/403 Blocked)', escalateRes.status === 400 || escalateRes.status === 403);

    // 6. Search & List Staff Directory
    const listRes = await request('GET', `/staff?search=${encodeURIComponent(staffEmail)}`, null, adminToken);
    assert('Test 6: Search & Filter Staff Directory Dataset', listRes.status === 200 && Array.isArray(listRes.body?.data) && listRes.body.data.length >= 1);

    // 7. Fetch Single Staff Details with Permissions
    const detailsRes = await request('GET', `/staff/${staffId}`, null, adminToken);
    assert('Test 7: Single Staff Profile Details & Permission List', detailsRes.status === 200 && detailsRes.body?.id === staffId && Array.isArray(detailsRes.body?.permissions));

    // 8. Suspend Staff Account
    const suspendRes = await request('POST', `/staff/${staffId}/suspend`, { action: 'suspend' }, adminToken);
    assert('Test 8: Suspend Staff Member Account & Revoke Tokens', suspendRes.status === 200 && suspendRes.body?.isActive === false);

    // 9. Reactivate Staff Account
    const activateRes = await request('POST', `/staff/${staffId}/suspend`, { action: 'activate' }, adminToken);
    assert('Test 9: Reactivate Staff Member Account', activateRes.status === 200 && activateRes.body?.isActive === true);

    // 10. List, Resend & Revoke Invitations
    const listInvRes = await request('GET', '/staff/invitations', null, adminToken);
    assert('Test 10: List Pending & Historical Staff Invitations', listInvRes.status === 200 && Array.isArray(listInvRes.body));

    const resendRes = await request('POST', `/staff/invitations/${inviteId}/resend`, {}, adminToken);
    assert('Test 11: Resend Staff Invitation Token', resendRes.status === 200 && Boolean(resendRes.body?.invitation?.token));

    const revokeRes = await request('POST', `/staff/invitations/${inviteId}/revoke`, {}, adminToken);
    assert('Test 12: Revoke Staff Invitation Token', revokeRes.status === 200 && revokeRes.body?.revoked === true);

    // 11. Staff Activity Audit Logs
    const activityRes = await request('GET', '/staff/activity', null, adminToken);
    assert('Test 13: Staff Audit Log Activity Stream Endpoint', activityRes.status === 200 && Array.isArray(activityRes.body));

    // 12. Roles & Permissions Matrix
    const rolesRes = await request('GET', '/staff/roles-permissions', null, adminToken);
    assert('Test 14: Roles & Permission Capabilities Matrix Endpoint', rolesRes.status === 200 && Array.isArray(rolesRes.body?.roles));

    // 13. Export Staff CSV Endpoint
    const exportRes = await request('GET', '/staff/export/csv', null, adminToken);
    assert('Test 15: Export Staff Directory CSV Endpoint', exportRes.status === 200 && typeof exportRes.body === 'string' && exportRes.body.includes('Full Name'));

    // 14. Cross-Tenant Staff Isolation
    const tenantBLogin = await request('POST', '/auth/login', { email: 'admin.standard@demo-library.com', password: 'Demo@12345' });
    const tenantBToken = tenantBLogin.body?.tokens?.accessToken || tenantBLogin.body?.token;

    const crossTenantRes = await request('GET', `/staff/${staffId}`, null, tenantBToken);
    assert('Test 16: Strict Cross-Tenant Staff Isolation (404 Not Found)', crossTenantRes.status === 404);

  } catch (err) {
    console.error('Test Suite Exception:', err);
  } finally {
    console.log(`\n======================================================`);
    console.log(`STAFF ACCESS MANAGEMENT TEST SUMMARY: PASS=${passCount} | FAIL=${failCount}`);
    console.log(`======================================================\n`);
    process.exit(failCount > 0 ? 1 : 0);
  }
}

runStaffSuite();
