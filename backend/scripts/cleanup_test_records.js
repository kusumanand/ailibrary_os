require('dotenv').config({ path: __dirname + '/../.env' });
const pool = require('../db/pool');

async function cleanup() {
  await pool.query(`DELETE FROM member_payments WHERE circulation_id IN ('3e32e835-aa01-4fd4-8fbc-58ee7a40b716', 'b4f6eb4c-92c2-4d29-a909-71bb8bfbf5d7')`);
  await pool.query(`DELETE FROM circulation_records WHERE id IN ('3e32e835-aa01-4fd4-8fbc-58ee7a40b716', 'b4f6eb4c-92c2-4d29-a909-71bb8bfbf5d7')`);
  await pool.query(`UPDATE book_copies SET status = 'available' WHERE id = '185cd6d9-baf0-4222-a067-a71919a53ad8'`);
  console.log('✅ Cleaned up duplicate test circulation records.');
  await pool.end();
}

cleanup().catch(err => { console.error(err); process.exit(1); });
