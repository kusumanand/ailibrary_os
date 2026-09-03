require('dotenv').config({ path: __dirname + '/../.env' });
const pool = require('../db/pool');

async function listTables() {
  const res = await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name");
  console.log('Tables:', res.rows.map(r => r.table_name));
  await pool.end();
}

listTables();
