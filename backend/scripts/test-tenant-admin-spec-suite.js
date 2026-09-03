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

async function runSpecSuite() {
  console.log('🏛️ Starting Tenant Admin Specification Verification Suite...\n');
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

  // 1. Authentication
  const login = await request('POST', '/auth/login', { email: 'admin.basic@demo-library.com', password: 'Demo@12345' });
  const token = login.body?.tokens?.accessToken || login.body?.token;
  test('Tenant Admin Login', login.status === 200 && Boolean(token), JSON.stringify(login.body));

  // 2. Book Copies & Barcodes
  const copiesRes = await request('GET', '/book-copies', null, token);
  test('GET /api/book-copies', copiesRes.status === 200 && Array.isArray(copiesRes.body), `Status: ${copiesRes.status}`);

  const barcodeGenRes = await request('POST', '/barcodes/generate', { count: 3, prefix: 'SPEC' }, token);
  test('POST /api/barcodes/generate', barcodeGenRes.status === 200 && barcodeGenRes.body.barcodes?.length === 3, JSON.stringify(barcodeGenRes.body));

  const barcodePrintRes = await request('POST', '/barcodes/print', { count: 5 }, token);
  test('POST /api/barcodes/print', barcodePrintRes.status === 200 && Array.isArray(barcodePrintRes.body.copiesToPrint), JSON.stringify(barcodePrintRes.body));

  // 3. Membership Plans CRUD
  const plansList = await request('GET', '/membership-plans', null, token);
  test('GET /api/membership-plans', plansList.status === 200 && Array.isArray(plansList.body), `Status: ${plansList.status}`);

  const newPlan = await request('POST', '/membership-plans', {
    name: 'Spec Test Plan ' + Date.now().toString().slice(-4),
    maxBooksAllowed: 5,
    maxBorrowDays: 21,
    finePerDay: 3.50,
    monthlyFee: 150.00
  }, token);
  test('POST /api/membership-plans', newPlan.status === 201 && Boolean(newPlan.body.id), JSON.stringify(newPlan.body));

  if (newPlan.body.id) {
    const updatePlan = await request('PUT', `/membership-plans/${newPlan.body.id}`, { finePerDay: 4.00 }, token);
    test('PUT /api/membership-plans/:id', updatePlan.status === 200 && updatePlan.body.finePerDay === 4, JSON.stringify(updatePlan.body));

    const deletePlan = await request('DELETE', `/membership-plans/${newPlan.body.id}`, null, token);
    test('DELETE /api/membership-plans/:id', deletePlan.status === 200, JSON.stringify(deletePlan.body));
  }

  // 4. Circulation Overdue
  const overdueRes = await request('GET', '/circulation/overdue', null, token);
  test('GET /api/circulation/overdue', overdueRes.status === 200 && Array.isArray(overdueRes.body), `Status: ${overdueRes.status}`);

  // 5. Roles & Permissions Catalog
  const rolesRes = await request('GET', '/roles', null, token);
  test('GET /api/roles', rolesRes.status === 200 && Array.isArray(rolesRes.body) && rolesRes.body.length >= 3, `Status: ${rolesRes.status}`);

  const permsRes = await request('GET', '/permissions', null, token);
  test('GET /api/permissions', permsRes.status === 200 && Array.isArray(permsRes.body) && permsRes.body.length > 50, `Status: ${permsRes.status}`);

  // 6. ERP Aliases
  const stdLogin = await request('POST', '/auth/login', { email: 'admin.standard@demo-library.com', password: 'Demo@12345' });
  const stdToken = stdLogin.body?.tokens?.accessToken;

  const vendorsRes = await request('GET', '/vendors/vendors', null, stdToken);
  test('GET /api/vendors', vendorsRes.status === 200 && Array.isArray(vendorsRes.body), `Status: ${vendorsRes.status}`);

  const poRes = await request('GET', '/purchase-orders/purchase-orders', null, stdToken);
  test('GET /api/purchase-orders', poRes.status === 200 && Array.isArray(poRes.body), `Status: ${poRes.status}`);

  const budgetsRes = await request('GET', '/budgets/budgets', null, stdToken);
  test('GET /api/budgets', budgetsRes.status === 200 && Array.isArray(budgetsRes.body), `Status: ${budgetsRes.status}`);

  // 7. Tenant Settings & Profile Sub-endpoints
  const tSettings = await request('GET', '/tenant/settings', null, token);
  test('GET /api/tenant/settings', tSettings.status === 200 && typeof tSettings.body === 'object', `Status: ${tSettings.status}`);

  const tProfile = await request('GET', '/tenant/profile', null, token);
  test('GET /api/tenant/profile', tProfile.status === 200 && Boolean(tProfile.body.subdomain), `Status: ${tProfile.status}`);

  const tCircRules = await request('GET', '/tenant/circulation-rules', null, token);
  test('GET /api/tenant/circulation-rules', tCircRules.status === 200 && Boolean(tCircRules.body.fineGracePeriodDays !== undefined), `Status: ${tCircRules.status}`);

  const tFineRules = await request('GET', '/tenant/fine-rules', null, token);
  test('GET /api/tenant/fine-rules', tFineRules.status === 200 && Boolean(tFineRules.body.planRates), `Status: ${tFineRules.status}`);

  // 8. Cross-Tenant IDOR Security Check
  const premiumLogin = await request('POST', '/auth/login', { email: 'admin.premium@demo-library.com', password: 'Demo@12345' });
  const premToken = premiumLogin.body?.tokens?.accessToken;

  // Attempt to access Basic tenant copy with Premium token should yield 404
  const idorCheck = await request('GET', `/book-copies/${copiesRes.body[0]?.id || '00000000-0000-0000-0000-000000000000'}`, null, premToken);
  test('Strict Cross-Tenant IDOR Isolation', idorCheck.status === 404 || idorCheck.status === 403, `Status: ${idorCheck.status}`);

  console.log(`\n======================================================`);
  console.log(`TENANT ADMIN SPEC TEST SUMMARY: PASS=${pass} | FAIL=${fail}`);
  console.log(`======================================================\n`);

  if (fail > 0) process.exit(1);
}

runSpecSuite().catch(err => {
  console.error('Spec test suite crashed:', err);
  process.exit(1);
});
