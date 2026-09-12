const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const pool = require('../db/pool');

async function inspectForeignKeys() {
  console.log('🔍 Inspecting all tables with branch_id in PostgreSQL...\n');

  const res = await pool.query(`
    SELECT table_name, column_name
    FROM information_schema.columns
    WHERE column_name = 'branch_id' AND table_schema = 'public'
  `);

  console.log('Tables containing branch_id:');
  for (const row of res.rows) {
    console.log(`- ${row.table_name}.${row.column_name}`);
  }

  // Check foreign key constraints pointing to branches(id)
  const fkRes = await pool.query(`
    SELECT
      tc.table_name,
      kcu.column_name,
      ccu.table_name AS foreign_table_name,
      ccu.column_name AS foreign_column_name,
      rc.delete_rule
    FROM information_schema.table_constraints AS tc
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
      AND ccu.table_schema = tc.table_schema
    JOIN information_schema.referential_constraints AS rc
      ON rc.constraint_name = tc.constraint_name
    WHERE ccu.table_name = 'branches';
  `);

  console.log('\nForeign key constraints referencing branches(id):');
  for (const row of fkRes.rows) {
    console.log(`- ${row.table_name}.${row.column_name} -> branches.${row.foreign_column_name} (ON DELETE ${row.delete_rule})`);
  }

  await pool.end();
}

inspectForeignKeys();
