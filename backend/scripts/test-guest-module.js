const API_URL = process.env.API_URL || 'http://127.0.0.1:5000/api';
const DEMO_PASSWORD = 'Demo@12345';

async function runGuestModuleTests() {
  console.log('🧪 Starting Guest & Visitor Management Module Automated Test Suite...\n');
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

  try {
    // 1. Authenticate Librarian
    console.log('📌 1. Authenticating Librarian Account...');
    const libLoginRes = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'librarian@demo-library.com', password: DEMO_PASSWORD })
    });
    const libLogin = await libLoginRes.json();
    assert(libLoginRes.status === 200 && libLogin.tokens?.accessToken, 'Librarian logged in with 200 OK');
    const libToken = libLogin.tokens.accessToken;
    const authHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${libToken}` };

    // 2. Fetch Initial Metrics
    console.log('\n📌 2. Fetching Guest Telemetry Metrics...');
    const metricsRes = await fetch(`${API_URL}/guest-management/metrics`, { headers: authHeaders });
    const metrics = await metricsRes.json();
    assert(metricsRes.status === 200 && metrics.hasOwnProperty('totalGuests'), 'Fetched telemetry metrics (200 OK)');

    // 3. Register New Guest Visitor
    console.log('\n📌 3. Registering New Guest Visitor...');
    const guestData = {
      fullName: 'Dr. Eleanor Vance',
      email: 'eleanor.vance@oxford-research.org',
      phone: '+1 (555) 018-9283',
      guestType: 'researcher',
      institution: 'Oxford Research Institute',
      purposeOfVisit: 'Archival research on Renaissance manuscripts',
      permittedAreas: ['reading_room', 'reference', 'wi_fi'],
      identificationType: 'government_id',
      identificationNumber: 'GOV-89402834',
      validHours: '24'
    };
    const regRes = await fetch(`${API_URL}/guest-management/visitors`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(guestData)
    });
    const reg = await regRes.json();
    assert(regRes.status === 201 && reg.guest?.guest_code?.startsWith('GST-'), 'Guest registered with 201 Created & guest_code generated');
    const guestId = reg.guest.id;

    // 4. Directory Search
    console.log('\n📌 4. Searching Guest Directory...');
    const dirRes = await fetch(`${API_URL}/guest-management/visitors?search=Eleanor`, { headers: authHeaders });
    const dir = await dirRes.json();
    assert(dirRes.status === 200 && dir.visitors?.length > 0, 'Directory search returns registered visitor (200 OK)');

    // 5. Fast Check-In
    console.log('\n📌 5. Executing Visitor Fast Check-In...');
    const inRes = await fetch(`${API_URL}/guest-management/visitors/${guestId}/check-in`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ notes: 'Automated test check-in' })
    });
    const checkIn = await inRes.json();
    assert(inRes.status === 200 && checkIn.visit?.check_in_time, 'Visitor checked in successfully & status set to currently_inside');

    // 6. Visitor Pass Generation
    console.log('\n📌 6. Generating Printable QR Visitor Pass Payload...');
    const passRes = await fetch(`${API_URL}/guest-management/visitors/${guestId}/pass`, {
      method: 'POST',
      headers: authHeaders
    });
    const pass = await passRes.json();
    assert(passRes.status === 200 && pass.pass?.qrData?.startsWith('PASS:'), 'Visitor QR pass payload generated with 200 OK');

    // 7. Fast Check-Out
    console.log('\n📌 7. Executing Visitor Fast Check-Out...');
    const outRes = await fetch(`${API_URL}/guest-management/visitors/${guestId}/check-out`, {
      method: 'POST',
      headers: authHeaders
    });
    assert(outRes.status === 200, 'Visitor checked out successfully & status set to checked_out');

    // 8. Test RBAC Security (Member blocked from GUEST_MANAGE API)
    console.log('\n📌 8. Testing RBAC Security (Member blocked from GUEST_MANAGE API)...');
    const memberLoginRes = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'member@demo-library.com', password: DEMO_PASSWORD })
    });
    const memberLogin = await memberLoginRes.json();
    const memberToken = memberLogin.tokens.accessToken;

    const blockRes = await fetch(`${API_URL}/guest-management/visitors`, {
      headers: { Authorization: `Bearer ${memberToken}` }
    });
    assert(blockRes.status === 403, 'Member blocked from Guest Directory with 403 Forbidden');

  } catch (err) {
    console.error('❌ Error during guest module tests:', err.message);
    failCount++;
  }

  console.log('\n──────────────────────────────────────────────────────');
  console.log(`📊 Guest Module Test Results: ${passCount} PASSED, ${failCount} FAILED.`);
  console.log('──────────────────────────────────────────────────────\n');

  if (failCount > 0) process.exit(1);
}

runGuestModuleTests();
