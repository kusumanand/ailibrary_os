require('dotenv').config({ path: __dirname + '/../.env' });
const pool = require('../db/pool');

async function inspectConstraints() {
  const res = await pool.query(`
    SELECT conname, relname, pg_get_constraintdef(c.oid) AS def
    FROM pg_constraint c
    JOIN pg_class t ON c.conrelid = t.oid
    WHERE t.relname IN ('guest_visitors', 'guest_requests', 'guest_enquiries', 'guest_visits', 'users')
    AND c.contype = 'c'
  `);
  console.log('Constraints:', res.rows);

  const userCols = await pool.query(`
    SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'users'
  `);
  console.log('users columns:', userCols.rows.map(r => r.column_name));

  await pool.end();
}

inspectConstraints();
