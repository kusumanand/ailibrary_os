const express = require('express');
const pool = require('../../db/pool');
const { authenticate, requireTenant, requirePermission, requireFeature } = require('../../middleware/rbac');
const { logAction } = require('../../utils/audit');

const router = express.Router();
router.use(authenticate, requireTenant);

// GET /api/erp/budgets/summary — Simple Library Budget Overview
router.get('/summary', requirePermission('VENDOR_VIEW'), requireFeature('VENDOR_MANAGEMENT'), async (req, res) => {
  try {
    const rawBranch = req.query.branchId || req.branchId || null;
    const effectiveBranchId = (rawBranch && rawBranch !== 'all') ? rawBranch : null;
    const erpRepository = require('./erp.repository');
    const data = await erpRepository.getBudgetSummary(req.tenantId, effectiveBranchId);
    res.json(data);
  } catch (err) {
    console.error('Budget summary error:', err);
    res.status(500).json({ error: 'Internal server error loading budget summary' });
  }
});

// PUT /api/erp/budgets/quick-update — Update Annual Library Budget
router.put('/quick-update', requirePermission('VENDOR_MANAGE'), requireFeature('VENDOR_MANAGEMENT'), async (req, res) => {
  const { totalBudget, fiscalYear, name } = req.body;
  const numBudget = parseFloat(totalBudget);
  if (isNaN(numBudget) || numBudget < 0) {
    return res.status(400).json({ error: 'Valid total budget amount is required' });
  }

  try {
    // Check if active budget exists
    const bRes = await pool.query(
      `SELECT id FROM fiscal_budgets WHERE tenant_id = $1 AND is_active = true ORDER BY created_at DESC LIMIT 1`,
      [req.tenantId]
    );

    if (bRes.rows.length > 0) {
      await pool.query(
        `UPDATE fiscal_budgets
         SET total_budget = $1,
             fiscal_year = COALESCE($2, fiscal_year),
             name = COALESCE($3, name),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $4 AND tenant_id = $5`,
        [numBudget, fiscalYear || null, name || null, bRes.rows[0].id, req.tenantId]
      );
    } else {
      await pool.query(
        `INSERT INTO fiscal_budgets (tenant_id, name, fiscal_year, total_budget, status, is_active)
         VALUES ($1, $2, $3, $4, 'active', true)`,
        [req.tenantId, name || `Library Budget ${fiscalYear || '2026-2027'}`, fiscalYear || '2026-2027', numBudget]
      );
    }

    // Sync to tenant_settings annual_budget
    await pool.query(
      `UPDATE tenant_settings SET annual_budget = $1 WHERE tenant_id = $2`,
      [numBudget, req.tenantId]
    );

    const erpRepository = require('./erp.repository');
    const summary = await erpRepository.getBudgetSummary(req.tenantId);
    res.json(summary);
  } catch (err) {
    console.error('Quick update budget error:', err);
    res.status(500).json({ error: 'Failed to update budget' });
  }
});

// GET /api/erp/budgets — List All Budgets with Calculated Metrics & Allocations
router.get('/', requirePermission('VENDOR_VIEW'), requireFeature('VENDOR_MANAGEMENT'), async (req, res) => {
  try {
    const { status, fiscalYear, branchId, search } = req.query;
    const rawBranch = branchId || req.branchId || null;
    const effectiveBranchId = (rawBranch && rawBranch !== 'all') ? rawBranch : null;
    let whereSql = `WHERE fb.tenant_id = $1`;
    const params = [req.tenantId];

    if (status) {
      params.push(status);
      whereSql += ` AND fb.status = $${params.length}`;
    }
    if (fiscalYear) {
      params.push(fiscalYear);
      whereSql += ` AND fb.fiscal_year = $${params.length}`;
    }
    if (effectiveBranchId) {
      params.push(effectiveBranchId);
      whereSql += ` AND (fb.branch_id = $${params.length} OR fb.scope = 'tenant')`;
    }
    if (search) {
      params.push(`%${search}%`);
      whereSql += ` AND (fb.name ILIKE $${params.length} OR fb.code ILIKE $${params.length})`;
    }

    const budgetsRes = await pool.query(
      `SELECT fb.id, fb.name, fb.code, fb.fiscal_year AS "fiscalYear",
              fb.budget_type AS "budgetType", fb.currency,
              fb.total_budget AS "totalBudget", fb.scope, fb.description,
              fb.status, fb.branch_id AS "branchId", br.name AS "branchName",
              fb.created_by AS "createdBy", u.full_name AS "creatorName",
              fb.approved_by AS "approvedBy", fb.rejection_reason AS "rejectionReason",
              fb.approval_date AS "approvalDate", fb.created_at AS "createdAt",
              fb.updated_at AS "updatedAt",
              COALESCE(SUM(ba.allocated_amount), fb.total_budget) AS "allocatedAmount",
              COALESCE(SUM(ba.committed_amount), fb.committed_amount, 0.00) AS "committedAmount",
              COALESCE(SUM(ba.spent_amount), fb.spent_amount, 0.00) AS "spentAmount"
       FROM fiscal_budgets fb
       LEFT JOIN branches br ON br.id = fb.branch_id
       LEFT JOIN users u ON u.id = fb.created_by
       LEFT JOIN budget_allocations ba ON ba.budget_id = fb.id
       ${whereSql}
       GROUP BY fb.id, br.name, u.full_name
       ORDER BY fb.created_at DESC`,
      params
    );

    // Fetch allocations for all returned budgets
    const budgetIds = budgetsRes.rows.map(r => r.id);
    let allocationsMap = {};
    if (budgetIds.length > 0) {
      const allocRes = await pool.query(
        `SELECT ba.id, ba.budget_id AS "budgetId", ba.category,
                ba.allocated_amount AS "allocatedAmount",
                ba.committed_amount AS "committedAmount",
                ba.spent_amount AS "spentAmount",
                ba.branch_id AS "branchId", br.name AS "branchName",
                ba.description
         FROM budget_allocations ba
         LEFT JOIN branches br ON br.id = ba.branch_id
         WHERE ba.budget_id = ANY($1::uuid[])
         ORDER BY ba.allocated_amount DESC`,
        [budgetIds]
      );
      allocRes.rows.forEach(a => {
        if (!allocationsMap[a.budgetId]) allocationsMap[a.budgetId] = [];
        allocationsMap[a.budgetId].push({
          ...a,
          allocatedAmount: parseFloat(a.allocatedAmount) || 0,
          committedAmount: parseFloat(a.committedAmount) || 0,
          spentAmount: parseFloat(a.spentAmount) || 0
        });
      });
    }

    const payload = budgetsRes.rows.map(b => {
      const total = parseFloat(b.totalBudget) || 0;
      const allocated = parseFloat(b.allocatedAmount) || 0;
      const committed = parseFloat(b.committedAmount) || 0;
      const spent = parseFloat(b.spentAmount) || 0;
      const available = Math.max(0, total - committed - spent);
      const unallocated = Math.max(0, total - allocated);

      return {
        id: b.id,
        name: b.name || `Budget ${b.fiscalYear || '2026-27'}`,
        code: b.code || `ACQ-${b.fiscalYear || '2026'}`,
        fiscalYear: b.fiscalYear || '2026-2027',
        budgetType: b.budgetType || 'Annual Acquisition',
        currency: b.currency || 'INR',
        totalBudget: total,
        allocatedAmount: allocated,
        committedAmount: committed,
        spentAmount: spent,
        availableAmount: available,
        unallocatedAmount: unallocated,
        scope: b.scope || 'tenant',
        status: b.status || 'active',
        branchId: b.branchId,
        branchName: b.branchName,
        creatorName: b.creatorName || 'Library Administrator',
        rejectionReason: b.rejectionReason,
        approvalDate: b.approvalDate,
        createdAt: b.createdAt,
        updatedAt: b.updatedAt,
        allocations: allocationsMap[b.id] || []
      };
    });

    res.json(payload);
  } catch (err) {
    console.error('List budgets error:', err);
    res.status(500).json({ error: 'Internal server error listing fiscal budgets' });
  }
});

// POST /api/erp/budgets — Create New Fiscal Budget (Draft or Submit)
router.post('/', requirePermission('VENDOR_MANAGE'), requireFeature('VENDOR_MANAGEMENT'), async (req, res) => {
  const {
    name,
    code,
    fiscalYear = '2026-2027',
    budgetType = 'Annual Acquisition',
    currency = 'INR',
    totalBudget,
    allocatedAmount,
    scope = 'tenant',
    branchId,
    description,
    status = 'draft',
    allocations = []
  } = req.body;

  const numericTotal = parseFloat(totalBudget || allocatedAmount);
  if (!numericTotal || numericTotal <= 0) {
    return res.status(400).json({ error: 'Budget name and valid total budget amount (> 0) are required' });
  }

  const budgetName = (name || `Budget ${fiscalYear}`).trim();
  const budgetCode = code || `ACQ-${(fiscalYear || '2026').replace(/\s+/g, '')}-${Math.floor(100 + Math.random() * 900)}`;

  // Validate allocations total
  let totalAllocated = 0;
  if (Array.isArray(allocations)) {
    totalAllocated = allocations.reduce((sum, a) => sum + (parseFloat(a.allocatedAmount) || 0), 0);
    if (totalAllocated > numericTotal) {
      return res.status(400).json({
        error: `Total allocated amount (₹${totalAllocated.toLocaleString()}) exceeds the total budget (₹${numericTotal.toLocaleString()})`
      });
    }
  }

  const initialStatus = ['draft', 'pending_approval', 'active'].includes(status) ? status : 'draft';

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const budgetRes = await client.query(
      `INSERT INTO fiscal_budgets (
         tenant_id, branch_id, name, code, fiscal_year, budget_type,
         currency, total_budget, scope, description, status, created_by
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING *`,
      [
        req.tenantId,
        branchId || null,
        budgetName,
        budgetCode.trim(),
        fiscalYear.trim(),
        budgetType,
        currency,
        numericTotal,
        scope,
        description || null,
        initialStatus,
        req.user.userId
      ]
    );

    const newBudget = budgetRes.rows[0];

    // Insert category allocations
    const createdAllocations = [];
    if (Array.isArray(allocations) && allocations.length > 0) {
      for (const a of allocations) {
        const allocAmount = parseFloat(a.allocatedAmount) || 0;
        if (allocAmount > 0 && a.category) {
          const allocRes = await client.query(
            `INSERT INTO budget_allocations (
               budget_id, tenant_id, category, allocated_amount,
               committed_amount, spent_amount, branch_id, description
             ) VALUES ($1, $2, $3, $4, 0.00, 0.00, $5, $6)
             RETURNING id, category, allocated_amount AS "allocatedAmount", branch_id AS "branchId"`,
            [newBudget.id, req.tenantId, a.category, allocAmount, a.branchId || branchId || null, a.description || null]
          );
          createdAllocations.push(allocRes.rows[0]);
        }
      }
    } else {
      // Default initial allocation for Book Acquisition
      const defAlloc = await client.query(
        `INSERT INTO budget_allocations (
           budget_id, tenant_id, category, allocated_amount, committed_amount, spent_amount, branch_id
         ) VALUES ($1, $2, 'Book Acquisition', $3, 0.00, 0.00, $4)
         RETURNING id, category, allocated_amount AS "allocatedAmount"`,
        [newBudget.id, req.tenantId, numericTotal, branchId || null]
      );
      createdAllocations.push(defAlloc.rows[0]);
    }

    // Send notification if submitted for approval
    if (initialStatus === 'pending_approval') {
      await client.query(
        `INSERT INTO notifications (tenant_id, type, category, priority, title, message, action_url)
         VALUES ($1, 'info', 'procurement', 'high', 'Budget Pending Approval', $2, '/dashboard?tab=erp')`,
        [
          req.tenantId,
          `Budget "${budgetName}" (₹${numericTotal.toLocaleString()}) has been submitted for fiscal authorization.`
        ]
      ).catch(() => null);
    }

    await client.query('COMMIT');

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: initialStatus === 'pending_approval' ? 'BUDGET_SUBMITTED' : 'BUDGET_CREATED',
      resourceType: 'fiscal_budgets',
      resourceId: newBudget.id,
      details: { name: budgetName, totalBudget: numericTotal, code: budgetCode, fiscalYear, status: initialStatus },
      ipAddress: req.ip
    });

    res.status(201).json({
      ...newBudget,
      totalBudget: numericTotal,
      allocations: createdAllocations
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Create budget error:', err);
    res.status(500).json({ error: 'Internal server error creating fiscal budget' });
  } finally {
    client.release();
  }
});

// GET /api/erp/budgets/:id — Single Budget Detail with Allocations & Linked POs
router.get('/:id', requirePermission('VENDOR_VIEW'), requireFeature('VENDOR_MANAGEMENT'), async (req, res) => {
  try {
    const budgetRes = await pool.query(
      `SELECT fb.*, br.name AS "branchName", u.full_name AS "creatorName",
              app.full_name AS "approverName"
       FROM fiscal_budgets fb
       LEFT JOIN branches br ON br.id = fb.branch_id
       LEFT JOIN users u ON u.id = fb.created_by
       LEFT JOIN users app ON app.id = fb.approved_by
       WHERE fb.id = $1 AND fb.tenant_id = $2`,
      [req.params.id, req.tenantId]
    );

    if (budgetRes.rows.length === 0) {
      return res.status(404).json({ error: 'Fiscal budget not found' });
    }

    const b = budgetRes.rows[0];

    const [allocRes, poRes, revRes] = await Promise.all([
      pool.query(
        `SELECT ba.*, br.name AS "branchName"
         FROM budget_allocations ba
         LEFT JOIN branches br ON br.id = ba.branch_id
         WHERE ba.budget_id = $1
         ORDER BY ba.allocated_amount DESC`,
        [req.params.id]
      ),
      pool.query(
        `SELECT po.id, po.po_number AS "poNumber", po.items_description AS items,
                po.total_amount AS amount, po.status, po.created_at AS date
         FROM purchase_orders po
         WHERE po.budget_id = $1 AND po.tenant_id = $2
         ORDER BY po.created_at DESC`,
        [req.params.id, req.tenantId]
      ),
      pool.query(
        `SELECT br.*, u.full_name AS "requesterName", a.full_name AS "approverName"
         FROM budget_revisions br
         LEFT JOIN users u ON u.id = br.requested_by
         LEFT JOIN users a ON a.id = br.approved_by
         WHERE br.budget_id = $1 AND br.tenant_id = $2
         ORDER BY br.revision_number DESC`,
        [req.params.id, req.tenantId]
      )
    ]);

    const total = parseFloat(b.total_budget) || 0;
    const committed = parseFloat(b.committed_amount) || 0;
    const spent = parseFloat(b.spent_amount) || 0;
    const available = Math.max(0, total - committed - spent);

    res.json({
      ...b,
      totalBudget: total,
      committedAmount: committed,
      spentAmount: spent,
      availableAmount: available,
      allocations: allocRes.rows.map(r => ({
        ...r,
        allocatedAmount: parseFloat(r.allocated_amount),
        committedAmount: parseFloat(r.committed_amount),
        spentAmount: parseFloat(r.spent_amount)
      })),
      purchaseOrders: poRes.rows.map(p => ({ ...p, amount: parseFloat(p.amount) })),
      revisions: revRes.rows
    });
  } catch (err) {
    if (err.code === '22P02') return res.status(404).json({ error: 'Fiscal budget not found' });
    console.error('Get budget error:', err);
    res.status(500).json({ error: 'Internal server error fetching fiscal budget' });
  }
});

// POST /api/erp/budgets/:id/submit — Submit Budget for Approval
router.post('/:id/submit', requirePermission('VENDOR_MANAGE'), requireFeature('VENDOR_MANAGEMENT'), async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE fiscal_budgets
       SET status = 'pending_approval', updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND tenant_id = $2 AND status = 'draft'
       RETURNING *`,
      [req.params.id, req.tenantId]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'Only draft budgets can be submitted for approval' });
    }

    const b = result.rows[0];

    await pool.query(
      `INSERT INTO notifications (tenant_id, type, category, priority, title, message, action_url)
       VALUES ($1, 'info', 'procurement', 'high', 'Budget Pending Approval', $2, '/dashboard?tab=erp')`,
      [
        req.tenantId,
        `Budget "${b.name}" (₹${parseFloat(b.total_budget).toLocaleString()}) requires approval.`
      ]
    ).catch(() => null);

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'BUDGET_SUBMITTED',
      resourceType: 'fiscal_budgets',
      resourceId: b.id,
      details: { name: b.name, totalBudget: b.total_budget },
      ipAddress: req.ip
    });

    res.json({ message: 'Budget submitted for approval successfully', budget: b });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error submitting budget' });
  }
});

// POST /api/erp/budgets/:id/approve — Approve Budget & Activate
router.post('/:id/approve', requirePermission('VENDOR_MANAGE'), requireFeature('VENDOR_MANAGEMENT'), async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE fiscal_budgets
       SET status = 'active', approved_by = $1, approval_date = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND tenant_id = $3
       RETURNING *`,
      [req.user.userId, req.params.id, req.tenantId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Budget not found' });
    }

    const b = result.rows[0];

    if (b.created_by) {
      await pool.query(
        `INSERT INTO notifications (tenant_id, recipient_id, type, category, priority, title, message, action_url)
         VALUES ($1, $2, 'success', 'procurement', 'normal', 'Budget Approved', $3, '/dashboard?tab=erp')`,
        [
          req.tenantId,
          b.created_by,
          `Your budget "${b.name}" (₹${parseFloat(b.total_budget).toLocaleString()}) has been approved and activated.`
        ]
      ).catch(() => null);
    }

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'BUDGET_APPROVED',
      resourceType: 'fiscal_budgets',
      resourceId: b.id,
      details: { name: b.name, totalBudget: b.total_budget },
      ipAddress: req.ip
    });

    res.json({ message: 'Budget approved and activated', budget: b });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error approving budget' });
  }
});

// POST /api/erp/budgets/:id/reject — Reject Budget with Mandatory Reason
router.post('/:id/reject', requirePermission('VENDOR_MANAGE'), requireFeature('VENDOR_MANAGEMENT'), async (req, res) => {
  const { reason } = req.body;
  if (!reason || !reason.trim()) {
    return res.status(400).json({ error: 'Rejection reason is mandatory' });
  }

  try {
    const result = await pool.query(
      `UPDATE fiscal_budgets
       SET status = 'rejected', rejection_reason = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND tenant_id = $3
       RETURNING *`,
      [reason.trim(), req.params.id, req.tenantId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Budget not found' });
    }

    const b = result.rows[0];

    if (b.created_by) {
      await pool.query(
        `INSERT INTO notifications (tenant_id, recipient_id, type, category, priority, title, message, action_url)
         VALUES ($1, $2, 'warning', 'procurement', 'high', 'Budget Rejected', $3, '/dashboard?tab=erp')`,
        [
          req.tenantId,
          b.created_by,
          `Budget "${b.name}" was rejected. Reason: ${reason}`
        ]
      ).catch(() => null);
    }

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'BUDGET_REJECTED',
      resourceType: 'fiscal_budgets',
      resourceId: b.id,
      details: { name: b.name, rejectionReason: reason },
      ipAddress: req.ip
    });

    res.json({ message: 'Budget rejected', budget: b });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error rejecting budget' });
  }
});

// POST /api/erp/budgets/:id/revise — Request & Record Authorized Revision
router.post('/:id/revise', requirePermission('VENDOR_MANAGE'), requireFeature('VENDOR_MANAGEMENT'), async (req, res) => {
  const { revisedAmount, reason } = req.body;
  if (!revisedAmount || parseFloat(revisedAmount) <= 0 || !reason) {
    return res.status(400).json({ error: 'Revised amount (> 0) and justification reason are required' });
  }

  const numericRevised = parseFloat(revisedAmount);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const curRes = await client.query(
      `SELECT total_budget, committed_amount, spent_amount
       FROM fiscal_budgets
       WHERE id = $1 AND tenant_id = $2
       FOR UPDATE`,
      [req.params.id, req.tenantId]
    );

    if (curRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Budget not found' });
    }

    const cur = curRes.rows[0];
    const prevAmount = parseFloat(cur.total_budget);

    // Count revisions
    const revCountRes = await client.query(
      `SELECT COUNT(*) FROM budget_revisions WHERE budget_id = $1`,
      [req.params.id]
    );
    const revNum = parseInt(revCountRes.rows[0].count, 10) + 1;

    await client.query(
      `INSERT INTO budget_revisions (
         budget_id, tenant_id, revision_number, previous_amount, revised_amount,
         reason, requested_by, approved_by
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $7)`,
      [req.params.id, req.tenantId, revNum, prevAmount, numericRevised, reason, req.user.userId]
    );

    const updateRes = await client.query(
      `UPDATE fiscal_budgets
       SET total_budget = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND tenant_id = $3
       RETURNING *`,
      [numericRevised, req.params.id, req.tenantId]
    );

    await client.query('COMMIT');

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'BUDGET_REVISED',
      resourceType: 'fiscal_budgets',
      resourceId: req.params.id,
      details: { previousAmount: prevAmount, revisedAmount: numericRevised, reason, revisionNumber: revNum },
      ipAddress: req.ip
    });

    res.json({ message: 'Budget revised successfully', budget: updateRes.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Internal server error revising budget' });
  } finally {
    client.release();
  }
});

// POST /api/erp/budgets/:id/close — Close Fiscal Year Budget
router.post('/:id/close', requirePermission('VENDOR_MANAGE'), requireFeature('VENDOR_MANAGEMENT'), async (req, res) => {
  const { notes } = req.body;
  try {
    const result = await pool.query(
      `UPDATE fiscal_budgets
       SET status = 'closed', closing_notes = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND tenant_id = $3
       RETURNING *`,
      [notes || 'Fiscal period closed.', req.params.id, req.tenantId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Budget not found' });
    }

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'BUDGET_CLOSED',
      resourceType: 'fiscal_budgets',
      resourceId: req.params.id,
      details: { notes },
      ipAddress: req.ip
    });

    res.json({ message: 'Budget closed successfully', budget: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error closing budget' });
  }
});

module.exports = router;
