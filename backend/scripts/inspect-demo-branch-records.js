const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const pool = require('../db/pool');

async function checkDetails() {
  console.log('🔍 Checking dependent records for all branches in demo tenants...\n');

  const branches = await pool.query(`
    SELECT b.id, b.tenant_id, t.name AS tenant_name, t.subdomain, b.name, b.code, b.is_active
    FROM branches b
    JOIN tenants t ON t.id = b.tenant_id
    ORDER BY t.subdomain, b.created_at ASC
  `);

  for (const b of branches.rows) {
    console.log(`\n🏢 [${b.subdomain}] Branch: "${b.name}" (Code: ${b.code}, ID: ${b.id})`);

    const [copies, users, racks, circ, shelves, transfersFrom, transfersTo, po] = await Promise.all([
      pool.query(`SELECT id, barcode, book_id FROM book_copies WHERE branch_id = $1`, [b.id]),
      pool.query(`SELECT id, email, role, full_name FROM users WHERE branch_id = $1`, [b.id]),
      pool.query(`SELECT id, floor, rack_number FROM rack_locations WHERE branch_id = $1`, [b.id]),
      pool.query(`SELECT id, member_id, status FROM circulation_records WHERE branch_id = $1`, [b.id]),
      pool.query(`SELECT id, name FROM shelves WHERE branch_id = $1`, [b.id]),
      pool.query(`SELECT id FROM book_transfers WHERE from_branch_id = $1`, [b.id]),
      pool.query(`SELECT id FROM book_transfers WHERE to_branch_id = $1`, [b.id]),
      pool.query(`SELECT id, po_number FROM purchase_orders WHERE branch_id = $1`, [b.id])
    ]);

    console.log(`   Copies: ${copies.rows.length}`);
    if (copies.rows.length > 0) {
      console.log(`     Barcodes: ${copies.rows.map(c => c.barcode).join(', ')}`);
    }
    console.log(`   Users: ${users.rows.length}`);
    if (users.rows.length > 0) {
      console.log(`     Users: ${users.rows.map(u => `${u.email} (${u.role})`).join(', ')}`);
    }
    console.log(`   Racks: ${racks.rows.length}, Shelves: ${shelves.rows.length}, Circ: ${circ.rows.length}, TransfersFrom: ${transfersFrom.rows.length}, TransfersTo: ${transfersTo.rows.length}, POs: ${po.rows.length}`);
  }

  await pool.end();
}

checkDetails();
