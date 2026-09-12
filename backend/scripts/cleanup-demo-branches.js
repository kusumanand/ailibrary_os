const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const pool = require('../db/pool');

async function cleanup() {
  console.log('🧹 Starting Demo Account Branch Cleanup...');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Get all demo tenants
    const demoTenantsRes = await client.query(`
      SELECT id, name, subdomain FROM tenants WHERE subdomain IN ('demo-basic', 'demo-standard', 'demo-premium')
    `);

    for (const tenant of demoTenantsRes.rows) {
      console.log(`\n🏢 Processing Tenant: "${tenant.name}" (${tenant.subdomain} - ${tenant.id})`);

      // 1. Ensure Main Branch exists
      let mainBranchId;
      const mainRes = await client.query(`
        SELECT id FROM branches WHERE tenant_id = $1 AND (code = 'MAIN' OR LOWER(name) = 'main branch') ORDER BY created_at ASC LIMIT 1
      `, [tenant.id]);

      if (mainRes.rows.length > 0) {
        mainBranchId = mainRes.rows[0].id;
        await client.query(`UPDATE branches SET name = 'Main Branch', code = 'MAIN', is_active = true WHERE id = $1`, [mainBranchId]);
      } else {
        const newMain = await client.query(`
          INSERT INTO branches (tenant_id, name, code, address, is_active)
          VALUES ($1, 'Main Branch', 'MAIN', 'Central Campus Main Library', true)
          RETURNING id
        `, [tenant.id]);
        mainBranchId = newMain.rows[0].id;
      }
      console.log(`  ✅ Main Branch ID: ${mainBranchId}`);

      // 2. Ensure Semi Branch exists
      let semiBranchId;
      const semiRes = await client.query(`
        SELECT id FROM branches WHERE tenant_id = $1 AND (code = 'SEMI' OR code = 'SM-001' OR LOWER(name) LIKE '%semi%') ORDER BY created_at ASC LIMIT 1
      `, [tenant.id]);

      if (semiRes.rows.length > 0) {
        semiBranchId = semiRes.rows[0].id;
        await client.query(`UPDATE branches SET name = 'Semi Branch', code = 'SEMI', is_active = true WHERE id = $1`, [semiBranchId]);
      } else {
        const newSemi = await client.query(`
          INSERT INTO branches (tenant_id, name, code, address, is_active)
          VALUES ($1, 'Semi Branch', 'SEMI', 'North Campus Semi Branch Annex', true)
          RETURNING id
        `, [tenant.id]);
        semiBranchId = newSemi.rows[0].id;
      }
      console.log(`  ✅ Semi Branch ID: ${semiBranchId}`);

      // 3. Find all other extra branches for this tenant
      const extraBranchesRes = await client.query(`
        SELECT id, name, code FROM branches
        WHERE tenant_id = $1 AND id NOT IN ($2, $3)
      `, [tenant.id, mainBranchId, semiBranchId]);

      if (extraBranchesRes.rows.length > 0) {
        console.log(`  ⚠️ Found ${extraBranchesRes.rows.length} extra branches to clean up:`);
        for (const eb of extraBranchesRes.rows) {
          console.log(`     - "${eb.name}" (Code: ${eb.code}, ID: ${eb.id})`);

          // Safe Reassignments before deletion
          // Reassign book copies
          await client.query(`UPDATE book_copies SET branch_id = $1 WHERE branch_id = $2`, [semiBranchId, eb.id]);
          // Reassign users
          await client.query(`UPDATE users SET branch_id = $1 WHERE branch_id = $2`, [mainBranchId, eb.id]);
          // Reassign rack locations & shelves
          await client.query(`UPDATE rack_locations SET branch_id = $1 WHERE branch_id = $2`, [mainBranchId, eb.id]);
          await client.query(`UPDATE shelves SET branch_id = $1 WHERE branch_id = $2`, [mainBranchId, eb.id]);
          // Reassign circulation records
          await client.query(`UPDATE circulation_records SET branch_id = $1 WHERE branch_id = $2`, [mainBranchId, eb.id]);
          await client.query(`UPDATE circulation_records SET return_branch_id = $1 WHERE return_branch_id = $2`, [mainBranchId, eb.id]);
          // Reassign book transfers
          await client.query(`UPDATE book_transfers SET from_branch_id = $1 WHERE from_branch_id = $2`, [mainBranchId, eb.id]);
          await client.query(`UPDATE book_transfers SET to_branch_id = $1 WHERE to_branch_id = $2`, [semiBranchId, eb.id]);
          // Reassign other dependent records
          await client.query(`UPDATE purchase_orders SET branch_id = $1 WHERE branch_id = $2`, [mainBranchId, eb.id]);
          await client.query(`UPDATE acquisition_requests SET branch_id = $1 WHERE branch_id = $2`, [mainBranchId, eb.id]);
          await client.query(`UPDATE goods_receipts SET branch_id = $1 WHERE branch_id = $2`, [mainBranchId, eb.id]);
          await client.query(`UPDATE events SET branch_id = $1 WHERE branch_id = $2`, [mainBranchId, eb.id]);
          await client.query(`UPDATE library_operating_hours SET branch_id = $1 WHERE branch_id = $2`, [mainBranchId, eb.id]);
          await client.query(`UPDATE library_holidays SET branch_id = $1 WHERE branch_id = $2`, [mainBranchId, eb.id]);
          await client.query(`UPDATE kiosks SET branch_id = $1 WHERE branch_id = $2`, [mainBranchId, eb.id]);
          await client.query(`UPDATE staff_invitations SET branch_id = $1 WHERE branch_id = $2`, [mainBranchId, eb.id]);
          await client.query(`UPDATE user_branch_access SET branch_id = $1 WHERE branch_id = $2`, [mainBranchId, eb.id]);
          await client.query(`UPDATE analytics_alerts SET branch_id = $1 WHERE branch_id = $2`, [mainBranchId, eb.id]);
          await client.query(`UPDATE scheduled_reports SET branch_id = $1 WHERE branch_id = $2`, [mainBranchId, eb.id]);
          await client.query(`UPDATE notifications SET branch_id = $1 WHERE branch_id = $2`, [mainBranchId, eb.id]);
          await client.query(`UPDATE audit_logs SET branch_id = $1 WHERE branch_id = $2`, [mainBranchId, eb.id]);
          await client.query(`UPDATE fiscal_budgets SET branch_id = $1 WHERE branch_id = $2`, [mainBranchId, eb.id]);
          await client.query(`UPDATE budget_allocations SET branch_id = $1 WHERE branch_id = $2`, [mainBranchId, eb.id]);
          await client.query(`UPDATE guest_visits SET branch_id = $1 WHERE branch_id = $2`, [mainBranchId, eb.id]);
          await client.query(`UPDATE guest_visitors SET branch_id = $1 WHERE branch_id = $2`, [mainBranchId, eb.id]);
          await client.query(`UPDATE guest_requests SET branch_id = $1 WHERE branch_id = $2`, [mainBranchId, eb.id]);
          await client.query(`UPDATE guest_enquiries SET branch_id = $1 WHERE branch_id = $2`, [mainBranchId, eb.id]);
          await client.query(`UPDATE reservations SET pickup_branch_id = $1 WHERE pickup_branch_id = $2`, [mainBranchId, eb.id]);

          // Now safely delete the extra branch
          await client.query(`DELETE FROM branches WHERE id = $1`, [eb.id]);
          console.log(`     🗑️ Deleted extra branch ${eb.id}`);
        }
      } else {
        console.log(`  ✨ Tenant already has only the two valid branches.`);
      }

      // Assign assistant librarian specifically to Semi Branch for rich RBAC demo
      const assistantRes = await client.query(`
        SELECT id FROM users WHERE tenant_id = $1 AND role = 'assistant_librarian' LIMIT 1
      `, [tenant.id]);
      if (assistantRes.rows.length > 0) {
        await client.query(`UPDATE users SET branch_id = $1 WHERE id = $2`, [semiBranchId, assistantRes.rows[0].id]);
        console.log(`  👤 Assigned Assistant Librarian to Semi Branch for branch-locked role demonstration.`);
      }

      // Final count verification for tenant
      const countRes = await client.query(`SELECT COUNT(*) AS count FROM branches WHERE tenant_id = $1`, [tenant.id]);
      console.log(`  📊 Final branch count for ${tenant.subdomain}: ${countRes.rows[0].count}`);
    }

    await client.query('COMMIT');
    console.log('\n🎉 Demo Account Branch Cleanup completed successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Cleanup failed:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

cleanup();
