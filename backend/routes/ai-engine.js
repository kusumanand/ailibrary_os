const express = require('express');
const pool = require('../db/pool');
const { authenticate, requireTenant, requirePermission, requireFeature } = require('../middleware/rbac');

const router = express.Router();

router.use(authenticate, requireTenant);

// GET /api/ai-engine/summary — staff analytics aggregations from circulation history
router.get('/summary', requirePermission('AI_INSIGHTS_VIEW'), requireFeature('AI_ENGINE'), async (req, res) => {
  try {
    const tenantId = req.tenantId;

    const trendingResult = await pool.query(
      `SELECT
         b.category,
         COUNT(cr.id) FILTER (WHERE cr.issued_at >= CURRENT_DATE - INTERVAL '30 days') AS recent_count,
         COUNT(cr.id) FILTER (WHERE cr.issued_at >= CURRENT_DATE - INTERVAL '60 days' AND cr.issued_at < CURRENT_DATE - INTERVAL '30 days') AS prior_count
       FROM books b
       LEFT JOIN book_copies bc ON bc.book_id = b.id
       LEFT JOIN circulation_records cr ON cr.copy_id = bc.id
       WHERE b.tenant_id = $1 AND b.category IS NOT NULL
       GROUP BY b.category
       ORDER BY recent_count DESC
       LIMIT 5`,
      [tenantId]
    );

    const maxRecent = Math.max(1, ...trendingResult.rows.map(r => parseInt(r.recent_count)));
    const trendingCategories = trendingResult.rows.map(r => {
      const recent = parseInt(r.recent_count);
      const prior = parseInt(r.prior_count);
      const growthPct = prior > 0 ? Math.round(((recent - prior) / prior) * 100) : (recent > 0 ? 100 : 0);
      return {
        category: r.category,
        demandScore: Math.round((recent / maxRecent) * 100),
        growth: `${growthPct >= 0 ? '+' : ''}${growthPct}%`,
        recentBorrows: recent
      };
    });

    const deadStockResult = await pool.query(
      `SELECT
         b.id, b.title, COUNT(DISTINCT bc.id) AS copies, MAX(cr.issued_at) AS last_borrowed
       FROM books b
       JOIN book_copies bc ON bc.book_id = b.id
       LEFT JOIN circulation_records cr ON cr.copy_id = bc.id
       WHERE b.tenant_id = $1
       GROUP BY b.id, b.title
       HAVING MAX(cr.issued_at) IS NULL OR MAX(cr.issued_at) < CURRENT_DATE - INTERVAL '14 days'
       ORDER BY last_borrowed ASC NULLS FIRST
       LIMIT 5`,
      [tenantId]
    );

    const deadStockAlerts = deadStockResult.rows.map(r => {
      const lastBorrowedDays = r.last_borrowed
        ? Math.floor((Date.now() - new Date(r.last_borrowed).getTime()) / 86400000)
        : null;
      return {
        id: r.id,
        title: r.title,
        copies: parseInt(r.copies),
        lastBorrowedDays,
        action: lastBorrowedDays === null ? 'Never borrowed — consider promotion' : 'Idle inventory — consider a featured display or clearance'
      };
    });

    res.json({ trendingCategories, deadStockAlerts });
  } catch (err) {
    console.error('AI engine summary error:', err);
    res.status(500).json({ error: 'Internal server error while computing AI engine summary' });
  }
});

// GET /api/ai-engine/recommendations — personalized recommendations for members
router.get('/recommendations', requirePermission('AI_RECOMMENDATIONS'), requireFeature('AI_RECOMMENDATIONS'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT b.id, b.title, b.author, b.category, b.publisher
       FROM books b
       WHERE b.tenant_id = $1 AND b.is_active = true
       ORDER BY b.created_at DESC
       LIMIT 6`,
      [req.tenantId]
    );
    res.json({ recommendations: result.rows });
  } catch (err) {
    console.error('AI recommendations error:', err);
    res.status(500).json({ error: 'Internal server error while computing AI recommendations' });
  }
});

module.exports = router;
