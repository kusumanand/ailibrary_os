const repo = require('./dashboard.repository');
const { VALID_RANGES } = require('./dashboard.types');
const pool = require('../../db/pool');
const llm = require('../../services/llmService');
const { PLAN_FEATURE_FLAGS } = require('../../config/featureFlags');

async function dashboardFor(user, range = '30d', page = 1, limit = 10, branchId = null) {
  if (user.role === 'super_admin') return { role: user.role, platform: await repo.platformDashboard() };
  if (user.role === 'member') {
    const effectiveBranchId = user.branchId || user.branch_id || branchId;
    return { role: user.role, member: await repo.memberDashboard(user.tenantId, user.userId, effectiveBranchId) };
  }

  let tier = (user.tier || user.subscription_tier || 'basic').toLowerCase();
  if (!user.tier && !user.subscription_tier && user.tenantId) {
    try {
      const tRes = await pool.query('SELECT subscription_tier FROM tenants WHERE id = $1', [user.tenantId]);
      if (tRes.rows.length > 0 && tRes.rows[0].subscription_tier) {
        tier = tRes.rows[0].subscription_tier.toLowerCase();
      }
    } catch (e) {}
  }

  const enabledFeatures = PLAN_FEATURE_FLAGS[tier] || PLAN_FEATURE_FLAGS.basic;
  const isAiAllowed = enabledFeatures.has('AI_ENGINE');

  const isBranchScopedStaff = ['librarian', 'assistant_librarian'].includes(user.role);
  const effectiveBranchId = isBranchScopedStaff ? (user.branchId || user.branch_id || branchId) : branchId;
  const days = VALID_RANGES[range] || 30;

  if (user.tenantId && user.role !== 'super_admin') {
    try {
      const branchesRepository = require('../branches/branches.repository');
      await branchesRepository.ensureMainBranchForTenant(user.tenantId, user.userId || user.id);
    } catch (bErr) {
      console.warn('Dashboard ensure Main Branch check:', bErr.message);
    }
  }

  const [overview, activity, details, insights] = await Promise.all([
    repo.tenantOverview(user.tenantId, effectiveBranchId),
    repo.activity(user.tenantId, days, effectiveBranchId),
    repo.tenantDetails(user.tenantId, page, limit, effectiveBranchId),
    isAiAllowed ? aiInsights(user.tenantId, effectiveBranchId) : Promise.resolve(null)
  ]);

  return {
    role: user.role,
    overview,
    activity,
    ...details,
    aiInsights: insights
  };
}

const aiCache = new Map();
const AI_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes cache for AI summaries

async function aiInsights(tenantId, branchId = null) {
  const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
  const bId = isUuid ? branchId : null;
  const bFilterBc = bId ? `AND bc.branch_id = '${bId}'` : '';
  const bFilterCr = bId ? `AND cr.branch_id = '${bId}'` : '';

  const [highDemand, deadStock, categoryVelocity, topDemandedBooks] = await Promise.all([
    pool.query(
      `SELECT
        b.category,
        COUNT(cr.id)::int AS "issueCount",
        COUNT(DISTINCT b.id)::int AS "titlesCount"
       FROM books b
       LEFT JOIN book_copies bc ON bc.book_id = b.id AND bc.tenant_id = $1 ${bFilterBc}
       LEFT JOIN circulation_records cr ON cr.copy_id = bc.id ${bFilterCr}
       WHERE b.tenant_id = $1 ${bId ? `AND EXISTS (SELECT 1 FROM book_copies bc2 WHERE bc2.book_id = b.id AND bc2.branch_id = '${bId}')` : ''}
       GROUP BY b.category
       ORDER BY COUNT(cr.id) DESC
       LIMIT 5`,
      [tenantId]
    ),

    pool.query(
      `SELECT
        b.id,
        b.title,
        b.author,
        b.category,
        COUNT(bc.id)::int AS "copiesCount"
       FROM books b
       JOIN book_copies bc ON bc.book_id = b.id AND bc.tenant_id = $1 ${bFilterBc}
       LEFT JOIN circulation_records cr ON cr.copy_id = bc.id ${bFilterCr}
       WHERE b.tenant_id = $1
       GROUP BY b.id, b.title, b.author, b.category
       HAVING COUNT(cr.id) = 0
       ORDER BY b.title
       LIMIT 5`,
      [tenantId]
    ),

    pool.query(
      `SELECT
        COALESCE(b.category, 'General') AS category,
        ROUND(COUNT(cr.id)::numeric / NULLIF(COUNT(DISTINCT b.id), 0), 2)::float AS "circulationVelocity"
       FROM books b
       LEFT JOIN book_copies bc ON bc.book_id = b.id AND bc.tenant_id = $1 ${bFilterBc}
       LEFT JOIN circulation_records cr ON cr.copy_id = bc.id AND cr.issued_at >= CURRENT_DATE - INTERVAL '60 days' ${bFilterCr}
       WHERE b.tenant_id = $1 ${bId ? `AND EXISTS (SELECT 1 FROM book_copies bc3 WHERE bc3.book_id = b.id AND bc3.branch_id = '${bId}')` : ''}
       GROUP BY b.category
       ORDER BY "circulationVelocity" DESC LIMIT 5`,
      [tenantId]
    ),

    pool.query(
      `SELECT
        b.id,
        b.title,
        b.author,
        b.category,
        COUNT(cr.id)::int AS "issueCount"
       FROM books b
       JOIN book_copies bc ON bc.book_id = b.id AND bc.tenant_id = $1 ${bFilterBc}
       JOIN circulation_records cr ON cr.copy_id = bc.id ${bFilterCr}
       WHERE b.tenant_id = $1
       GROUP BY b.id, b.title, b.author, b.category
       ORDER BY COUNT(cr.id) DESC
       LIMIT 5`,
      [tenantId]
    )
  ]);

  const topCategory = highDemand.rows[0]?.category || 'General';
  const topCategoryLoans = highDemand.rows[0]?.issueCount || 0;
  const deadCount = deadStock.rows.length;
  const isConfigured = llm.isConfigured();
  const cacheKey = `${tenantId}:${bId || 'all'}`;
  const cached = aiCache.get(cacheKey);

  let executiveSummary = `Telemetry tracking standard operational parameters. Top circulating category is ${topCategory} with ${topCategoryLoans} active loans. ${deadCount} titles flagged for low velocity optimization.`;
  let provenance = 'DATABASE_METRICS';

  if (cached && (Date.now() - cached.timestamp < AI_CACHE_TTL_MS)) {
    executiveSummary = cached.summary;
    provenance = cached.provenance;
  } else if (isConfigured && (highDemand.rows.length > 0 || deadStock.rows.length > 0)) {
    // Non-blocking or quick timeout (2000ms max) for LLM synthesis to never stall page load
    try {
      const topBook = topDemandedBooks.rows[0]?.title || 'catalog titles';
      const llmPromise = llm.generateText({
        system: 'You are an executive library intelligence assistant inside LIBRARICORE. Provide a concise, highly professional 2-sentence summary of collection circulation velocity and inventory optimization recommendations.',
        prompt: `Current branch telemetry:
- Top circulating category: "${topCategory}" with ${topCategoryLoans} recent checkouts
- Most demanded book: "${topBook}"
- Stagnant/Dead stock titles count: ${deadCount}
- Category velocity leaders: ${categoryVelocity.rows.map(c => `${c.category} (${c.circulationVelocity}x)`).join(', ') || 'N/A'}

Provide an executive recommendation.`,
        maxTokens: 140
      });

      // Cap LLM latency to 2000ms to preserve instant sub-second response
      const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('LLM_TIMEOUT')), 2000));
      const aiResult = await Promise.race([llmPromise, timeoutPromise]);
      if (aiResult) {
        executiveSummary = aiResult;
        provenance = 'REAL_AI_RESPONSE';
        aiCache.set(cacheKey, { summary: executiveSummary, provenance, timestamp: Date.now() });
      }
    } catch (err) {
      // Gracefully continue with database metrics summary without blocking
    }
  }

  const recommendations = [
    {
      id: 'rec-1',
      title: 'High Demand Surge in ' + topCategory,
      description: highDemand.rows[0]
        ? `Borrowing frequency for ${topCategory} is leading circulation (${topCategoryLoans} loans). Consider expanding inventory or ordering new acquisitions.`
        : 'Circulation velocity is evenly distributed across catalog categories.',
      impact: 'High',
      action: 'View Procurement',
      href: '/tenant/procurement'
    },
    {
      id: 'rec-2',
      title: 'Under-Utilized Inventory (Dead Stock)',
      description: deadCount > 0
        ? `${deadCount} catalog titles have zero recorded circulation. Recommend featured display, catalog promotion, or shelf relocation.`
        : 'Zero stagnant inventory detected. All titles maintaining healthy circulation.',
      impact: 'Medium',
      action: 'View Inventory',
      href: '/tenant/books'
    },
    {
      id: 'rec-3',
      title: 'Acquisition & Hold Optimization',
      description: topDemandedBooks.rows.length > 0
        ? `"${topDemandedBooks.rows[0].title}" by ${topDemandedBooks.rows[0].author || 'Unknown'} is experiencing highest hold velocity. Adding extra copies recommended.`
        : 'Hold queues and reservation turnaround are currently within optimal thresholds.',
      impact: 'Medium',
      action: 'View Books',
      href: '/tenant/books'
    }
  ];

  return {
    highDemandCategories: highDemand.rows,
    potentialDeadStock: deadStock.rows,
    categoryVelocity: categoryVelocity.rows,
    topDemandedBooks: topDemandedBooks.rows,
    recommendations,
    executiveSummary,
    provenance,
    isAiConfigured: isConfigured
  };
}

module.exports = { dashboardFor, aiInsights };