require('dotenv').config({ path: __dirname + '/../.env' });
const fs = require('fs');
const pool = require('../db/pool');

async function migrate() {
  const sql = fs.readFileSync(__dirname + '/../db/migrations/017_multi_branch_hardening.sql', 'utf8');
  await pool.query(sql);
  console.log('✅ Migration 017 applied successfully!');
  await pool.end();
}

migrate().catch((err) => {
  console.error('Migration 017 error:', err);
  process.exit(1);
});
