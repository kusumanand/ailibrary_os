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

async function runAssistantLibrarianSuite() {
  console.log('📖 Starting Assistant Librarian Specification Verification Suite...\n');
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

  // 1. Assistant Librarian Authentication
  const login = await request('POST', '/auth/login', { email: 'assistant.basic@demo-library.com', password: 'Demo@12345' });
  const token = login.body?.tokens?.accessToken || login.body?.token;
  test('Assistant Librarian Login & Token Verification', login.status === 200 && Boolean(token), JSON.stringify(login.body));

  // 2. Operational Console Dashboard
  const dashRes = await request('GET', '/dashboard', null, token);
  test('GET /api/dashboard for Assistant Librarian', dashRes.status === 200 && (dashRes.body.totalBooks !== undefined || dashRes.body.overview !== undefined), `Status: ${dashRes.status}`);

  // 3. Book Catalog & Copies Viewing
  const booksRes = await request('GET', '/books', null, token);
  test('GET /api/books (Catalog)', booksRes.status === 200 && (Array.isArray(booksRes.body) || Array.isArray(booksRes.body.data)), `Status: ${booksRes.status}`);

  const copiesRes = await request('GET', '/book-copies', null, token);
  test('GET /api/book-copies (Inventory)', copiesRes.status === 200 && Array.isArray(copiesRes.body), `Status: ${copiesRes.status}`);

  const testCopyId = copiesRes.body[0]?.id;
  if (testCopyId) {
    const condUpdate = await request('PATCH', `/book-copies/${testCopyId}/condition`, { condition: 'good', notes: 'Inspected by assistant librarian' }, token);
    test('PATCH /api/book-copies/:id/condition (Permitted Condition Update)', condUpdate.status === 200 && condUpdate.body.condition === 'good', JSON.stringify(condUpdate.body));
  }

  // 4. Circulation & Overdue
  const circRes = await request('GET', '/circulation', null, token);
  test('GET /api/circulation (Loans)', circRes.status === 200 && Array.isArray(circRes.body), `Status: ${circRes.status}`);

  const overdueRes = await request('GET', '/circulation/overdue', null, token);
  test('GET /api/circulation/overdue (Overdue Queue)', overdueRes.status === 200 && Array.isArray(overdueRes.body), `Status: ${overdueRes.status}`);

  // 5. Reservations Hold Queue
  const resvList = await request('GET', '/reservations', null, token);
  test('GET /api/reservations (Hold Queue)', resvList.status === 200 && Array.isArray(resvList.body), `Status: ${resvList.status}`);

  // 6. Members View
  const membersRes = await request('GET', '/members', null, token);
  test('GET /api/members (Directory View)', membersRes.status === 200 && (Array.isArray(membersRes.body) || Array.isArray(membersRes.body.data)), `Status: ${membersRes.status}`);

  // 7. Notifications
  const notifRes = await request('GET', '/notifications', null, token);
  test('GET /api/notifications (Operational Alerts)', notifRes.status === 200 && Array.isArray(notifRes.body), `Status: ${notifRes.status}`);

  // 8. RBAC Security Boundaries: Assistant Librarian MUST NOT access Administrative & Governance Endpoints
  const staffBlock = await request('GET', '/staff', null, token);
  test('Assistant Librarian Blocked from Staff Management', staffBlock.status === 403, `Status: ${staffBlock.status}`);

  const switchPlanBlock = await request('PATCH', '/tenant/subscription', { tier: 'premium' }, token);
  test('Assistant Librarian Blocked from Subscription Plan Switch', switchPlanBlock.status === 403, `Status: ${switchPlanBlock.status}`);

  const rolesEditBlock = await request('PUT', '/roles/assistant_librarian/permissions', { permissions: [] }, token);
  test('Assistant Librarian Blocked from RBAC Role Modification', rolesEditBlock.status === 403, `Status: ${rolesEditBlock.status}`);

  const erpBlock = await request('GET', '/vendors', null, token);
  test('Assistant Librarian Blocked from Vendor/ERP Procurement', erpBlock.status === 403, `Status: ${erpBlock.status}`);

  console.log(`\n======================================================`);
  console.log(`ASSISTANT LIBRARIAN SPEC TEST SUMMARY: PASS=${pass} | FAIL=${fail}`);
  console.log(`======================================================\n`);

  if (fail > 0) process.exit(1);
}

runAssistantLibrarianSuite().catch(err => {
  console.error('Assistant Librarian spec suite crashed:', err);
  process.exit(1);
});
