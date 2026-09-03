require('dotenv').config({ path: __dirname + '/../.env' });
const pool = require('../db/pool');

async function test() {
  try {
    const copyRes = await pool.query('SELECT id, tenant_id FROM book_copies LIMIT 1');
    const copy = copyRes.rows[0];
    const status = 'in_repair';
    const newCondition = status === 'damaged' ? 'damaged' : (status === 'lost' ? 'lost' : null);

    const res = await pool.query(
      `UPDATE book_copies
       SET status = $1, condition = COALESCE($2, condition)
       WHERE id = $3 AND tenant_id = $4
       RETURNING id, barcode, status, condition`,
      [status, newCondition, copy.id, copy.tenant_id]
    );
    console.log('Query success:', res.rows[0]);
  } catch (e) {
    console.error('Query error:', e);
  } finally {
    await pool.end();
  }
}
test();
