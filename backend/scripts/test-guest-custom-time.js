const API_URL = process.env.API_URL || 'http://127.0.0.1:5000/api';
const DEMO_PASSWORD = 'Demo@12345';

async function testCustomTimeFlow() {
  console.log('🧪 Testing Check-In / Check-Out Custom Time Options...\n');

  // 1. Log in
  const libLoginRes = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'librarian@demo-library.com', password: DEMO_PASSWORD })
  });
  const libLogin = await libLoginRes.json();
  const token = libLogin.tokens?.accessToken;
  const authHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  // 2. Register visitor with custom checkInTime
  const pastCheckIn = new Date(Date.now() - 90 * 60 * 1000).toISOString(); // 90 mins ago
  const regRes = await fetch(`${API_URL}/guest-management/visitors`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      fullName: 'Marcus Aurelius TimeTest',
      phone: '9876543210',
      guestType: 'researcher',
      purposeOfVisit: 'Historical Archives Study',
      identificationType: 'government_id',
      identificationNumber: 'GOV-TIME-9988',
      checkInTime: pastCheckIn,
      autoCheckIn: true
    })
  });
  const reg = await regRes.json();
  console.log('1. Registration with Check-In Time result:', regRes.status, reg.guest?.guest_code, 'Status:', reg.guest?.status);
  if (regRes.status !== 201 || reg.guest?.status !== 'currently_inside') {
    throw new Error('Registration with custom checkInTime failed');
  }

  const guestId = reg.guest.id;

  // 3. Check visitor listing returns latest_check_in
  const listRes = await fetch(`${API_URL}/guest-management/visitors?search=TimeTest`, { headers: authHeaders });
  const list = await listRes.json();
  const visitorRecord = list.visitors?.find(v => v.id === guestId);
  console.log('2. Visitor in directory has latest_check_in:', visitorRecord?.latest_check_in);
  if (!visitorRecord?.latest_check_in) {
    throw new Error('latest_check_in not returned in directory list');
  }

  // 4. Check out with custom checkOutTime (30 mins ago -> 60 mins duration)
  const customCheckOut = new Date(Date.now() - 30 * 60 * 1000).toISOString();
  const outRes = await fetch(`${API_URL}/guest-management/visitors/${guestId}/check-out`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ checkOutTime: customCheckOut })
  });
  const out = await outRes.json();
  console.log('3. Custom Check-Out result:', outRes.status, out.message);
  if (outRes.status !== 200) {
    throw new Error('Custom checkOut failed');
  }

  // 5. Verify visits log
  const visitsRes = await fetch(`${API_URL}/guest-management/visits/all`, { headers: authHeaders });
  const visitsData = await visitsRes.json();
  const visit = visitsData.visits?.find(v => v.guest_id === guestId);
  console.log('4. Recorded visit log:', {
    check_in_time: visit?.check_in_time,
    check_out_time: visit?.check_out_time,
    duration_minutes: visit?.duration_minutes,
    status: visit?.status
  });

  if (!visit || visit.status !== 'checked_out' || visit.duration_minutes !== 60) {
    throw new Error(`Duration check failed. Expected 60 mins, got: ${visit?.duration_minutes}`);
  }

  console.log('\n✅ ALL CUSTOM CHECK-IN & CHECK-OUT TIME TESTS PASSED SUCCESSFULLY!');
}

testCustomTimeFlow().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
