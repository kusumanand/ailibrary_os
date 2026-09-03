require('dotenv').config({ path: __dirname + '/../.env' });
const pool = require('../db/pool');
const { dashboardFor } = require('../modules/dashboard/dashboard.service');

async function debug() {
  try {
    const adminUser = (await pool.query("SELECT * FROM users WHERE email='admin.basic@demo-library.com'")).rows[0];
    const contextUser = {
      userId: adminUser.id,
      tenantId: adminUser.tenant_id,
      role: adminUser.role,
      branchId: adminUser.branch_id
    };
    console.log('Context User:', contextUser);
    const data = await dashboardFor(contextUser, '30d', 1, 10);
    console.log('Dashboard Data Success:', Object.keys(data));
  } catch (err) {
    console.error('DEBUG ERROR:', err);
  } finally {
    await pool.end();
  }
}

debug();
