const express = require('express');
const pool = require('../db/pool');
const { authenticate, requireTenant, requirePermission } = require('../middleware/rbac');
const { logAction } = require('../utils/audit');

const router = express.Router();

router.use(authenticate, requireTenant);

const VALID_TIERS = ['basic', 'standard', 'premium'];

// PATCH /api/tenant/subscription — switch tenant plan
router.patch('/subscription', requirePermission('SUBSCRIPTION_MANAGE'), async (req, res) => {
  const { tier } = req.body;

  const normalizedTier = (tier || '').toLowerCase();
  if (!VALID_TIERS.includes(normalizedTier)) {
    return res.status(400).json({ error: `tier must be one of: ${VALID_TIERS.join(', ')}` });
  }

  try {
    const maxBranches = normalizedTier === 'basic' ? 1 : normalizedTier === 'standard' ? 5 : 999;

    const result = await pool.query(
      `UPDATE tenants SET subscription_tier = $1, max_branches = $2 WHERE id = $3
       RETURNING id, name, subdomain, subscription_tier AS tier`,
      [normalizedTier, maxBranches, req.tenantId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'TENANT_PLAN_SWITCH',
      resourceType: 'tenants',
      resourceId: req.tenantId,
      details: { newTier: normalizedTier },
      ipAddress: req.ip
    });

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Switch tenant plan error:', err);
    res.status(500).json({ error: 'Internal server error while switching plan' });
  }
});

module.exports = router;
