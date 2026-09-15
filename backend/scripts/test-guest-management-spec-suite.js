require('dotenv').config({ path: __dirname + '/../.env' });
const http = require('http');

const API_BASE = 'http://127.0.0.1:5000/api';

async function request(method, path, payload, token, extraHeaders = {}) {
  const reqHeaders = { 'Content-Type': 'application/json', ...extraHeaders };
  if (token) reqHeaders['Authorization'] = 'Bearer ' + token;

  const res = await fetch(API_BASE + path, {
    method,
    headers: reqHeaders,
    body: payload ? JSON.stringify(payload) : undefined
  });

  let body = null;
  const text = await res.text();
  try {
    body = JSON.parse(text);
  } catch (e) {
    body = text;
  }
  return { status: res.status, body };
}

async function runGuestTestSuite() {
  console.log('👥 Starting LIBRARICORE — Guest Management Comprehensive Specification Test Suite...\n');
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

  // 1. Authenticate All 3 Roles
  const adminLogin = await request('POST', '/auth/login', { email: 'admin.basic@demo-library.com', password: 'Demo@12345' });
  const adminToken = adminLogin.body?.tokens?.accessToken || adminLogin.body?.token;
  test('Tenant Admin Login', adminLogin.status === 200 && Boolean(adminToken), JSON.stringify(adminLogin.body));

  const libLogin = await request('POST', '/auth/login', { email: 'librarian.basic@demo-library.com', password: 'Demo@12345' });
  const libToken = libLogin.body?.tokens?.accessToken || libLogin.body?.token;
  test('Librarian Login', libLogin.status === 200 && Boolean(libToken), JSON.stringify(libLogin.body));

  const asstLogin = await request('POST', '/auth/login', { email: 'assistant.basic@demo-library.com', password: 'Demo@12345' });
  const asstToken = asstLogin.body?.tokens?.accessToken || asstLogin.body?.token;
  test('Assistant Librarian Login', asstLogin.status === 200 && Boolean(asstToken), JSON.stringify(asstLogin.body));

  // 2. Telemetry & Analytics Dashboard
  const metricsRes = await request('GET', '/guest-management/metrics', null, adminToken);
  test('GET /api/guest-management/metrics (Telemetry)', metricsRes.status === 200 && metricsRes.body.totalGuests !== undefined, JSON.stringify(metricsRes.body));

  // 3a. Rejection when Government ID is missing
  const missingGovIdRes = await request('POST', '/guests', {
    fullName: 'No Gov ID Visitor',
    phone: '9876543210',
    purposeOfVisit: 'Testing Gov ID requirement'
  }, adminToken);
  test('POST /api/guests (Reject when Government ID is missing)', missingGovIdRes.status === 400 && missingGovIdRes.body?.error?.includes('Government ID is required'), JSON.stringify(missingGovIdRes.body));

  // 3b. Rejection when phone has letters or special characters
  const invalidPhoneRes1 = await request('POST', '/guests', {
    fullName: 'Invalid Phone Visitor',
    identificationNumber: 'GOV-TEST-101',
    phone: '987-abc-1234',
    purposeOfVisit: 'Testing phone validation'
  }, adminToken);
  test('POST /api/guests (Reject letters/special chars in phone)', invalidPhoneRes1.status === 400 && invalidPhoneRes1.body?.error?.includes('10 digits'), JSON.stringify(invalidPhoneRes1.body));

  // 3c. Rejection when phone has fewer than 10 digits
  const invalidPhoneRes2 = await request('POST', '/guests', {
    fullName: 'Incomplete Phone Visitor',
    identificationNumber: 'GOV-TEST-102',
    phone: '9876543',
    purposeOfVisit: 'Testing phone validation'
  }, adminToken);
  test('POST /api/guests (Reject incomplete phone < 10 digits)', invalidPhoneRes2.status === 400 && invalidPhoneRes2.body?.error?.includes('10 digits'), JSON.stringify(invalidPhoneRes2.body));

  // 3d. Rejection when phone has more than 10 digits
  const invalidPhoneRes3 = await request('POST', '/guests', {
    fullName: 'Too Long Phone Visitor',
    identificationNumber: 'GOV-TEST-103',
    phone: '9876543210123',
    purposeOfVisit: 'Testing phone validation'
  }, adminToken);
  test('POST /api/guests (Reject phone > 10 digits)', invalidPhoneRes3.status === 400 && invalidPhoneRes3.body?.error?.includes('10 digits'), JSON.stringify(invalidPhoneRes3.body));

  // 3e. Register Walk-In Guest with valid Government ID and 10-digit phone
  const uniqueCode = `test-guest-${Date.now()}`;
  const testGovId = `GOV-${Math.floor(100000 + Math.random() * 900000)}`;
  const regRes = await request('POST', '/guests', {
    fullName: `Visitor ${uniqueCode}`,
    email: `${uniqueCode}@sample.org`,
    phone: '9876543210',
    identificationType: 'national_id',
    identificationNumber: testGovId,
    guestType: 'researcher',
    institution: 'Oxford Humanities Institute',
    purposeOfVisit: 'Archival manuscript consultation and AI catalog research',
    validHours: 48
  }, adminToken);
  test('POST /api/guests (Register Walk-In Guest with Gov ID & 10-digit phone)', regRes.status === 201 && regRes.body?.guest?.id && regRes.body?.guest?.identification_number === testGovId, JSON.stringify(regRes.body));
  const guestId = regRes.body?.guest?.id;

  // 4. Search & Directory
  const dirRes = await request('GET', `/guests?search=${encodeURIComponent(uniqueCode)}`, null, adminToken);
  test('GET /api/guests (Search & Directory)', dirRes.status === 200 && Array.isArray(dirRes.body?.visitors) && dirRes.body.visitors.length > 0, JSON.stringify(dirRes.body));

  // 5. Guest Profile Details & History
  if (guestId) {
    const getRes = await request('GET', `/guests/${guestId}`, null, adminToken);
    test('GET /api/guests/:id (Profile & Timeline)', getRes.status === 200 && getRes.body?.guest?.id === guestId, JSON.stringify(getRes.body));

    // 6. Update Guest Profile
    const patchRes = await request('PATCH', `/guests/${guestId}`, { purposeOfVisit: 'Updated research scope' }, adminToken);
    test('PATCH /api/guests/:id (Update Profile)', patchRes.status === 200 && patchRes.body?.guest?.purpose_of_visit === 'Updated research scope', JSON.stringify(patchRes.body));

    // 7. Check-In & Check-Out Workflow
    const checkInRes = await request('POST', `/guests/${guestId}/check-in`, { notes: 'Issued desk reading badge' }, libToken);
    test('POST /api/guests/:id/check-in (Check-in Desk)', checkInRes.status === 200 && checkInRes.body?.visit?.id, JSON.stringify(checkInRes.body));

    const checkOutRes = await request('POST', `/guests/${guestId}/check-out`, {}, asstToken);
    test('POST /api/guests/:id/check-out (Check-out Desk by Assistant)', checkOutRes.status === 200, JSON.stringify(checkOutRes.body));

    // 8. Block & Unblock Guest
    const blockRes = await request('POST', `/guests/${guestId}/block`, { reason: 'Policy violation test' }, adminToken);
    test('POST /api/guests/:id/block', blockRes.status === 200 && blockRes.body?.guest?.status === 'blocked', JSON.stringify(blockRes.body));

    const unblockRes = await request('POST', `/guests/${guestId}/unblock`, {}, adminToken);
    test('POST /api/guests/:id/unblock', unblockRes.status === 200 && unblockRes.body?.guest?.status !== 'blocked', JSON.stringify(unblockRes.body));
  }

  // 9. Guest Requests Queue
  const reqCreate = await request('POST', '/guest-requests/create', {
    guestId: guestId || null,
    guestName: 'Dr. Jane Visitor',
    guestEmail: 'jane@academic.org',
    requestType: 'book_enquiry',
    subject: 'Access to rare archival collection',
    details: 'Need 2 hours in reading room for thesis reference.'
  }, adminToken);
  test('POST /api/guest-requests/create', reqCreate.status === 201 && reqCreate.body?.request?.id, JSON.stringify(reqCreate.body));
  const requestId = reqCreate.body?.request?.id;

  if (requestId) {
    const reqUpdate = await request('PUT', `/guest-requests/${requestId}`, {
      status: 'approved',
      responseNotes: 'Approved for special reading room desk 4'
    }, libToken);
    test('PUT /api/guest-requests/:id (Approve/Process Request)', reqUpdate.status === 200 && reqUpdate.body?.request?.status === 'approved', JSON.stringify(reqUpdate.body));
  }

  // 10. Guest Enquiries Queue
  const enqCreate = await request('POST', '/guest-enquiries/create', {
    guestId: guestId || null,
    guestName: 'Alex Visitor',
    guestEmail: 'alex@community.net',
    guestPhone: '+1 555 432 1098',
    category: 'membership',
    subject: 'Membership fee inquiry',
    message: 'What are the seasonal subscription discounts?'
  }, adminToken);
  test('POST /api/guest-enquiries/create', enqCreate.status === 201 && enqCreate.body?.enquiry?.id, JSON.stringify(enqCreate.body));
  const enquiryId = enqCreate.body?.enquiry?.id;

  if (enquiryId) {
    const enqReply = await request('PATCH', `/guest-enquiries/${enquiryId}`, {
      response: 'Annual passes have a 20% discount this quarter.',
      status: 'resolved'
    }, asstToken);
    test('PATCH /api/guest-enquiries/:id (Reply & Resolve Enquiry)', enqReply.status === 200 && enqReply.body?.enquiry?.status === 'resolved', JSON.stringify(enqReply.body));
  }

  // 11. Guest -> Member Conversion Workflow
  if (guestId) {
    const convertRes = await request('POST', `/guests/${guestId}/convert-member`, {
      membershipType: 'standard'
    }, adminToken);
    test('POST /api/guests/:id/convert-member (Convert to Member)', convertRes.status === 200 && Boolean(convertRes.body?.memberId), JSON.stringify(convertRes.body));
  }

  // 12. Cross-Tenant IDOR Security Test
  const altLogin = await request('POST', '/auth/login', { email: 'admin@demo-library.com', password: 'Demo@12345' });
  const altToken = altLogin.body?.tokens?.accessToken || altLogin.body?.token;

  if (altToken && guestId) {
    const idorBlock = await request('GET', `/guests/${guestId}`, null, altToken);
    test('Strict Multi-Tenant IDOR Protection (Tenant B blocked from Tenant A guest)', idorBlock.status === 404, `Status: ${idorBlock.status}`);
  }

  console.log(`\n======================================================`);
  console.log(`GUEST MANAGEMENT TEST SUMMARY: PASS=${pass} | FAIL=${fail}`);
  console.log(`======================================================\n`);

  if (fail > 0) process.exit(1);
}

runGuestTestSuite().catch(err => {
  console.error('Guest Management spec suite crashed:', err);
  process.exit(1);
});
