require('dotenv').config({ path: __dirname + '/../.env' });
const pool = require('../db/pool');

async function inspect() {
  const cols = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'audit_logs'");
  console.log('audit_logs columns:', cols.rows.map(r => r.column_name));
  await pool.end();
}

inspect();
