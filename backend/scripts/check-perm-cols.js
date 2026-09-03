require('dotenv').config({ path: __dirname + '/../.env' });
const pool = require('../db/pool');

async function check() {
  const r = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'permissions'");
  console.log('permissions columns:', r.rows);
  await pool.end();
}
check();
