const repo = require('./dashboard.repository');
const { VALID_RANGES } = require('./dashboard.types');
async function dashboardFor(user, range, page, limit) {
  if (user.role === 'super_admin') return { role: user.role, platform: await repo.platformDashboard() };
  if (user.role === 'member') return { role: user.role, member: await repo.memberDashboard(user.tenantId, user.userId) };
  const [overview, activity, details] = await Promise.all([repo.tenantOverview(user.tenantId), repo.activity(user.tenantId, VALID_RANGES[range]), repo.tenantDetails(user.tenantId, page, limit)]);
  return { role: user.role, overview, activity, ...details, aiInsights: user.role === 'tenant_admin' && user.tier === 'premium' ? await aiInsights(user.tenantId) : null };
}
async function aiInsights(tenantId) {
  const pool = require('../../db/pool');

  const [highDemand, deadStock] = await Promise.all([
    pool.query(
      `SELECT
        b.category,
        COUNT(cr.id) AS "issueCount"
       FROM books b
       LEFT JOIN book_copies bc ON bc.book_id = b.id
       LEFT JOIN circulation_records cr ON cr.copy_id = bc.id
       WHERE b.tenant_id = $1
       GROUP BY b.category
       ORDER BY COUNT(cr.id) DESC
       LIMIT 5`,
      [tenantId]
    ),

    pool.query(
      `SELECT
        b.title,
        COUNT(cr.id) AS "issueCount"
       FROM books b
       LEFT JOIN book_copies bc ON bc.book_id = b.id
       LEFT JOIN circulation_records cr ON cr.copy_id = bc.id
       WHERE b.tenant_id = $1
       GROUP BY b.id
       HAVING COUNT(cr.id) = 0
       ORDER BY b.title
       LIMIT 5`,
      [tenantId]
    )
  ]);

  return {
    highDemandCategories: highDemand.rows,
    potentialDeadStock: deadStock.rows
  };
}

module.exports = { dashboardFor };