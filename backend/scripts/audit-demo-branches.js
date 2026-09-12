const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const pool = require('../db/pool');

async function audit() {
  console.log('🔍 Auditing Tenants & Branches in PostgreSQL...\n');
  
  const tenantsRes = await pool.query(`
    SELECT t.id, t.name, t.subdomain, t.subscription_tier, COUNT(b.id) AS branch_count
    FROM tenants t
    LEFT JOIN branches b ON b.tenant_id = t.id
    GROUP BY t.id, t.name, t.subdomain, t.subscription_tier
    ORDER BY t.created_at ASC
  `);

  console.log('🏢 Tenants Overview:');
  for (const t of tenantsRes.rows) {
    console.log(`- Tenant: "${t.name}" | Subdomain: "${t.subdomain}" | Tier: ${t.subscription_tier} | Branches: ${t.branch_count} (ID: ${t.id})`);
    
    const branches = await pool.query(`
      SELECT b.id, b.name, b.code, b.is_active, b.created_at,
             (SELECT COUNT(*) FROM book_copies WHERE branch_id = b.id) AS book_copies_count,
             (SELECT COUNT(*) FROM users WHERE branch_id = b.id) AS users_count,
             (SELECT COUNT(*) FROM rack_locations WHERE branch_id = b.id) AS racks_count,
             (SELECT COUNT(*) FROM circulation_records WHERE branch_id = b.id) AS circ_count
      FROM branches b
      WHERE b.tenant_id = $1
      ORDER BY b.created_at ASC
    `, [t.id]);

    for (const b of branches.rows) {
      console.log(`    ├── Branch: "${b.name}" (Code: ${b.code}, Active: ${b.is_active}, ID: ${b.id})`);
      console.log(`    │   └─ Copies: ${b.book_copies_count} | Users: ${b.users_count} | Shelves/Racks: ${b.racks_count} | Circ: ${b.circ_count}`);
    }
  }

  await pool.end();
}

audit();
