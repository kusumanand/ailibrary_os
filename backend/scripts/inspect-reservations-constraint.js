require('dotenv').config({ path: __dirname + '/../.env' });
const pool = require('../db/pool');

async function inspect() {
  const r = await pool.query("SELECT conname, pg_get_constraintdef(oid) FROM pg_constraint WHERE conrelid = 'reservations'::regclass");
  console.log('reservations constraints:', r.rows);
  await pool.end();
}

inspect().catch(console.error);
