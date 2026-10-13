const pool = require('../db/pool');

async function seedGuestEvents() {
  try {
    const tenantsRes = await pool.query('SELECT id FROM tenants');
    for (const t of tenantsRes.rows) {
      const countRes = await pool.query('SELECT COUNT(*)::int AS count FROM guest_events WHERE tenant_id = $1', [t.id]);
      if (countRes.rows[0].count === 0) {
        await pool.query(`
          INSERT INTO guest_events (
            tenant_id, title, description, event_type, location,
            start_time, end_time, capacity, registered_count, status, is_public
          ) VALUES 
          ($1, 'AI in Library Science Workshop', 'Open registration session for guest researchers and university fellows exploring modern AI indexing.', 'workshop', 'Main Conference Hall A', NOW() + INTERVAL '3 days', NOW() + INTERVAL '3 days 2 hours', 50, 18, 'upcoming', true),
          ($1, 'Annual Heritage Book Fair', 'Community walk-in access with temporary visitor reading badges, archival showcase, and author signings.', 'book_fair', 'Central Exhibition Hall', NOW() + INTERVAL '7 days', NOW() + INTERVAL '7 days 6 hours', 200, 75, 'upcoming', true)
        `, [t.id]);
      }
    }
    console.log('✅ Guest events initialized successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Error seeding guest events:', err);
    process.exit(1);
  }
}

seedGuestEvents();
