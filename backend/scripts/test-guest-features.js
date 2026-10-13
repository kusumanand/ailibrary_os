const pool = require('../db/pool');
const guestService = require('../modules/guests/guests.service');

async function testGuestFeatures() {
  try {
    const tenantRes = await pool.query("SELECT id FROM tenants WHERE subdomain = 'demo-basic' LIMIT 1");
    const tenantId = tenantRes.rows[0].id;
    const userRes = await pool.query("SELECT id FROM users WHERE tenant_id = $1 AND role = 'tenant_admin' LIMIT 1", [tenantId]);
    const userId = userRes.rows[0].id;

    console.log('Testing Enquiry Creation...');
    const enquiry = await guestService.createEnquiry(tenantId, {
      guestName: 'Alex Research Fellow',
      guestEmail: 'alex@fellowship.edu',
      guestPhone: '9876543210',
      category: 'research_access',
      subject: 'Special Archive Access Request',
      message: 'Requesting access to the 19th-century manuscript archive for PhD dissertation.',
      priority: 'high'
    });
    console.log('✅ Enquiry created:', enquiry.id, enquiry.subject);

    const enquiries = await guestService.listEnquiries(tenantId);
    console.log(`✅ Fetched ${enquiries.length} enquiries.`);

    console.log('\nTesting Event Creation...');
    const newEvent = await guestService.createEvent(tenantId, userId, {
      title: 'Digital Preservation Summit 2026',
      description: 'Annual gathering on next-generation library cataloging and AI metadata preservation.',
      eventType: 'seminar',
      location: 'Auditorium Hall B',
      startTime: new Date(Date.now() + 86400000 * 5).toISOString(),
      endTime: new Date(Date.now() + 86400000 * 5 + 7200000).toISOString(),
      capacity: 120,
      status: 'upcoming',
      isPublic: true
    });
    console.log('✅ Event created:', newEvent.id, newEvent.title);

    console.log('\nTesting Event Update/Edit...');
    const updatedEvent = await guestService.updateEvent(newEvent.id, tenantId, userId, {
      title: 'Digital Preservation Summit 2026 (Updated)',
      capacity: 150,
      location: 'Grand Auditorium'
    });
    console.log('✅ Event updated:', updatedEvent.id, updatedEvent.title, 'Capacity:', updatedEvent.capacity);

    console.log('\nTesting Event List...');
    const events = await guestService.listEvents(tenantId);
    console.log(`✅ Fetched ${events.length} events.`);

    console.log('\nAll Backend Features Verified Successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Test failed:', err);
    process.exit(1);
  }
}

testGuestFeatures();
