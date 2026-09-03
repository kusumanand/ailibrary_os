require('dotenv').config({ path: __dirname + '/../.env' });
const pool = require('../db/pool');

async function inspect() {
  try {
    const tablesRes = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_name LIKE '%guest%'
    `);
    console.log('Guest tables:', tablesRes.rows.map(r => r.table_name));

    for (const row of tablesRes.rows) {
      const colRes = await pool.query(`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = $1
      `, [row.table_name]);
      console.log(`\nTable ${row.table_name}:`, colRes.rows.map(c => `${c.column_name} (${c.data_type})`));
    }
  } catch (err) {
    console.error('Inspect error:', err);
  } finally {
    await pool.end();
  }
}

inspect();
