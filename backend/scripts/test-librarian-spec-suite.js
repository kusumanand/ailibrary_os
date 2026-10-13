require('dotenv').config({ path: __dirname + '/../.env' });
const http = require('http');

const API_BASE = 'http://127.0.0.1:5000/api';

function request(method, path, payload, token, extraHeaders = {}) {
  return new Promise((resolve, reject) => {
    const dataStr = payload ? JSON.stringify(payload) : '';
    const reqHeaders = { 'Content-Type': 'application/json', ...extraHeaders };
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

async function runLibrarianSuite() {
  console.log('📚 Starting Librarian Specification Verification Suite...\n');
  let pass = 0;
  let fail = 0;

  function test(name, cond, details = '') {
    if (cond) {
      console.log(`  ✅ [PASS] ${name}`);
      pass++;
    } else {
      console.log(`  ❌ [FAIL] ${name} — ${details}`);
      fail++;
    }
  }

  // 1. Librarian Authentication
  let login = await request('POST', '/auth/login', { email: 'librarian@demo-library.com', password: 'Demo@12345' });
  if (login.status !== 200) {
    login = await request('POST', '/auth/login', { email: 'librarian.basic@demo-library.com', password: 'Demo@12345' });
  }
  const token = login.body?.tokens?.accessToken || login.body?.token;
  test('Librarian Login & Token Verification', login.status === 200 && Boolean(token), JSON.stringify(login.body));

  // 2. Dashboard Operational Stats
  const dashRes = await request('GET', '/dashboard', null, token);
  test('GET /api/dashboard for Librarian', dashRes.status === 200 && (dashRes.body.totalBooks !== undefined || dashRes.body.overview !== undefined), `Status: ${dashRes.status}`);

  // 3. Book Catalog & Copies
  const booksRes = await request('GET', '/books', null, token);
  test('GET /api/books (Catalog)', booksRes.status === 200 && (Array.isArray(booksRes.body) || Array.isArray(booksRes.body.data)), `Status: ${booksRes.status}`);

  const copiesRes = await request('GET', '/book-copies', null, token);
  test('GET /api/book-copies', copiesRes.status === 200 && Array.isArray(copiesRes.body), `Status: ${copiesRes.status}`);

  const testCopyId = copiesRes.body[0]?.id;
  if (testCopyId) {
    // 4. Inventory Copy Status Transitions
    const statusUpdate = await request('PATCH', `/book-copies/${testCopyId}/status`, { status: 'in_repair', reason: 'Cover binding loose' }, token);
    test('PATCH /api/book-copies/:id/status (in_repair)', statusUpdate.status === 200 && statusUpdate.body.status === 'in_repair', JSON.stringify(statusUpdate.body));

    const statusRestore = await request('PATCH', `/book-copies/${testCopyId}/status`, { status: 'available' }, token);
    test('PATCH /api/book-copies/:id/status (restore available)', statusRestore.status === 200 && statusRestore.body.status === 'available', JSON.stringify(statusRestore.body));

    const condUpdate = await request('PATCH', `/book-copies/${testCopyId}/condition`, { condition: 'good', notes: 'Checked by librarian' }, token);
    test('PATCH /api/book-copies/:id/condition', condUpdate.status === 200 && condUpdate.body.condition === 'good', JSON.stringify(condUpdate.body));
  }

  // 5. Reservations Lifecycle
  const booksList = Array.isArray(booksRes.body) ? booksRes.body : (booksRes.body.data || []);
  const bookId = booksList[0]?.id;

  const membersRes = await request('GET', '/members', null, token);
  const membersList = Array.isArray(membersRes.body) ? membersRes.body : (membersRes.body.data || []);
  const memberId = membersList[0]?.id;

  if (bookId && memberId) {
    const resvList = await request('GET', '/reservations', null, token);
    test('GET /api/reservations', resvList.status === 200 && Array.isArray(resvList.body), `Status: ${resvList.status}`);

    const existingResv = resvList.body.find(r => r.status === 'pending');
    if (existingResv) {
      const approveRes = await request('POST', `/reservations/${existingResv.id}/approve`, {}, token);
      test('POST /api/reservations/:id/approve', approveRes.status === 200 && approveRes.body.status === 'approved', JSON.stringify(approveRes.body));

      const readyRes = await request('POST', `/reservations/${existingResv.id}/ready`, {}, token);
      test('POST /api/reservations/:id/ready', readyRes.status === 200 && readyRes.body.status === 'ready', JSON.stringify(readyRes.body));

      const fulfillRes = await request('POST', `/reservations/${existingResv.id}/fulfill`, {}, token);
      test('POST /api/reservations/:id/fulfill', fulfillRes.status === 200 && fulfillRes.body.status === 'fulfilled', JSON.stringify(fulfillRes.body));
    }
  }

  // 6. Circulation & Overdue
  const overdueRes = await request('GET', '/circulation/overdue', null, token);
  test('GET /api/circulation/overdue', overdueRes.status === 200 && Array.isArray(overdueRes.body), `Status: ${overdueRes.status}`);

  if (memberId) {
    const reminderRes = await request('POST', '/notifications/overdue-reminder', { memberId }, token);
    test('POST /api/notifications/overdue-reminder', reminderRes.status === 201 && reminderRes.body.success === true, JSON.stringify(reminderRes.body));
  }

  // 7. RBAC Security Boundary: Librarian MUST NOT access Tenant Admin or Super Admin endpoints
  const staffBlock = await request('GET', '/staff', null, token);
  test('Librarian Blocked from Staff Management', staffBlock.status === 403, `Status: ${staffBlock.status}`);

  const switchPlanBlock = await request('PATCH', '/tenant/subscription', { tier: 'premium' }, token);
  test('Librarian Blocked from Subscription Plan Switch', switchPlanBlock.status === 403, `Status: ${switchPlanBlock.status}`);

  const rolesEditBlock = await request('PUT', '/roles/librarian/permissions', { permissions: [] }, token);
  test('Librarian Blocked from RBAC Role Modification', rolesEditBlock.status === 403, `Status: ${rolesEditBlock.status}`);

  console.log(`\n======================================================`);
  console.log(`LIBRARIAN SPEC TEST SUMMARY: PASS=${pass} | FAIL=${fail}`);
  console.log(`======================================================\n`);

  if (fail > 0) process.exit(1);
}

runLibrarianSuite().catch(err => {
  console.error('Librarian spec suite crashed:', err);
  process.exit(1);
});
