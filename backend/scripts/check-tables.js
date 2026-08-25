require('dotenv').config({ path: __dirname + '/../.env' });
const pool = require('../db/pool');

async function check() {
  const tables = await pool.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema='public' 
    ORDER BY table_name;
  `);

  console.log('\n📊 ALL CREATED TABLES IN "ai_library_os" DATABASE:\n');
  console.table(tables.rows);

  const counts = await pool.query(`
    SELECT 
      (SELECT COUNT(*) FROM tenants) AS total_tenants,
      (SELECT COUNT(*) FROM users) AS total_users,
      (SELECT COUNT(*) FROM permissions) AS total_permissions,
      (SELECT COUNT(*) FROM plan_feature_flags) AS total_feature_flags,
      (SELECT COUNT(*) FROM branches) AS total_branches
  `);

  console.log('\n📈 LIVE DATA COUNT IN DATABASE:\n');
  console.table(counts.rows);

  await pool.end();
}

check().catch(console.error);
