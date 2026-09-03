require('dotenv').config({ path: __dirname + '/../.env' });
const fs = require('fs');
const pool = require('../db/pool');

async function migrate() {
  const sql = fs.readFileSync(__dirname + '/../db/migrations/010_paid_registration_and_payments.sql', 'utf8');
  await pool.query(sql);
  console.log('✅ Migration 010 applied successfully!');
  await pool.end();
}

migrate().catch((err) => {
  console.error('Migration error:', err);
  process.exit(1);
});
