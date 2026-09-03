require('dotenv').config({ path: __dirname + '/../.env' });
const http = require('http');

const API_BASE = 'http://127.0.0.1:5000/api';

function request(method, path, payload, token) {
  return new Promise((resolve, reject) => {
    const dataStr = payload ? JSON.stringify(payload) : '';
    const reqHeaders = { 'Content-Type': 'application/json' };
    if (dataStr) reqHeaders['Content-Length'] = Buffer.byteLength(dataStr);
    if (token) reqHeaders['Authorization'] = 'Bearer ' + token;
    const req = http.request(API_BASE + path, { method, headers: reqHeaders }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); } catch (e) { resolve({ status: res.statusCode, body: data }); }
      });
    });
    req.on('error', reject);
    if (dataStr) req.write(dataStr);
    req.end();
  });
}

async function verifyPermissionsWorkflow() {
  console.log('🧪 Testing Granular Role Permissions Customization Workflow...\n');

  const login = await request('POST', '/auth/login', { email: 'admin.basic@demo-library.com', password: 'Demo@12345' });
  const token = login.body?.tokens?.accessToken || login.body?.token;
  if (!token) throw new Error('Login failed');

  // 1. Initial State
  const initial = await request('GET', '/staff/roles-permissions', null, token);
  console.log(`✅ 1. Fetched Roles Matrix (${initial.body.roles.length} roles) & Catalog (${initial.body.allPermissions.length} total capabilities)`);

  // 2. Customize Assistant Librarian permissions
  const customPerms = ['DASHBOARD_VIEW', 'BOOK_VIEW', 'BOOK_COPY_VIEW', 'BARCODE_VIEW', 'BOOK_CREATE', 'SHELF_VIEW'];
  const updateRes = await request('PUT', '/staff/roles-permissions', {
    role: 'assistant_librarian',
    permissions: customPerms
  }, token);

  if (updateRes.status !== 200) {
    throw new Error('Update failed: ' + JSON.stringify(updateRes.body));
  }
  console.log(`✅ 2. Successfully updated Assistant Librarian permissions (Count: ${updateRes.body.permissionsCount})`);

  // 3. Verify Customization is reflected
  const afterUpdate = await request('GET', '/staff/roles-permissions', null, token);
  const assistantAfter = afterUpdate.body.roles.find(r => r.role === 'assistant_librarian');
  if (!assistantAfter.isCustomized || assistantAfter.permissionsCount !== customPerms.length) {
    throw new Error('Verification failed: ' + JSON.stringify(assistantAfter));
  }
  console.log(`✅ 3. Verified role status isCustomized = ${assistantAfter.isCustomized} with exact permissions`);

  // 4. Reset to Defaults
  const resetRes = await request('POST', '/staff/roles-permissions/reset', { role: 'assistant_librarian' }, token);
  if (resetRes.status !== 200) {
    throw new Error('Reset failed: ' + JSON.stringify(resetRes.body));
  }
  console.log(`✅ 4. Successfully reset Assistant Librarian permissions back to system defaults`);

  // 5. Verify Clean State
  const finalState = await request('GET', '/staff/roles-permissions', null, token);
  const assistantFinal = finalState.body.roles.find(r => r.role === 'assistant_librarian');
  if (assistantFinal.isCustomized) {
    throw new Error('Clean state verification failed');
  }
  console.log(`✅ 5. Verified Assistant Librarian clean state (isCustomized = false, Count = ${assistantFinal.permissionsCount})\n`);
  console.log('🎉 ALL ROLE PERMISSIONS TESTS PASSED PERFECTLY!');
}

verifyPermissionsWorkflow().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
