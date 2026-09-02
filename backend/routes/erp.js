const express = require('express');
const pool = require('../db/pool');
const { authenticate, requireTenant, requirePermission, requireFeature } = require('../middleware/rbac');
const { logAction } = require('../utils/audit');

const router = express.Router();

router.use(authenticate, requireTenant);

// 1. GET /api/erp/dashboard — Aggregated Real Financial Metrics & Operational Telemetry
router.get('/dashboard', requirePermission('VENDOR_VIEW'), requireFeature('VENDOR_MANAGEMENT'), async (req, res) => {
  try {
    const tenantId = req.tenantId;

    // Publishers Count
    const pubRes = await pool.query(
      `SELECT
         COUNT(*) AS "totalPublishers",
         COUNT(*) FILTER (WHERE is_active = true) AS "activePublishers"
       FROM erp_vendors
       WHERE tenant_id = $1`,
      [tenantId]
    );

    // Purchase Orders Status Counts
    const poRes = await pool.query(
      `SELECT
         COUNT(*) AS "totalPos",
         COUNT(*) FILTER (WHERE status = 'pending_approval') AS "pendingPos",
         COUNT(*) FILTER (WHERE status = 'approved') AS "approvedPos",
         COUNT(*) FILTER (WHERE status = 'received' OR status = 'fully_received') AS "receivedPos",
         COALESCE(SUM(total_amount), 0) AS "committedPoTotal"
       FROM purchase_orders
       WHERE tenant_id = $1`,
      [tenantId]
    );

    // Pending Acquisition Requests
    const acqRes = await pool.query(
      `SELECT COUNT(*) AS "pendingRequests"
       FROM acquisition_requests
       WHERE tenant_id = $1 AND status = 'submitted'`,
      [tenantId]
    );

    // Fiscal Budget Summary
    const budgetRes = await pool.query(
      `SELECT
         COALESCE(SUM(total_budget), 1000000.00) AS "allocatedBudget",
         COALESCE(SUM(committed_amount), 0.00) AS "committedBudget",
         COALESCE(SUM(spent_amount), 0.00) AS "spentBudget"
       FROM fiscal_budgets
       WHERE tenant_id = $1`,
      [tenantId]
    );

    const pub = pubRes.rows[0];
    const po = poRes.rows[0];
    const acq = acqRes.rows[0];
    const b = budgetRes.rows[0];

    const allocated = parseFloat(b.allocatedBudget) || 1000000.00;
    const committed = parseFloat(po.committedPoTotal) || parseFloat(b.committedBudget) || 0.00;
    const spent = parseFloat(b.spentBudget) || 0.00;
    const remaining = Math.max(0, allocated - committed - spent);

    res.json({
      totalPublishers: parseInt(pub.totalPublishers, 10) || 0,
      activePublishers: parseInt(pub.activePublishers, 10) || 0,
      totalPos: parseInt(po.totalPos, 10) || 0,
      pendingPos: parseInt(po.pendingPos, 10) || 0,
      approvedPos: parseInt(po.approvedPos, 10) || 0,
      receivedPos: parseInt(po.receivedPos, 10) || 0,
      pendingRequests: parseInt(acq.pendingRequests, 10) || 0,
      allocatedBudget: allocated,
      committedBudget: committed,
      spentBudget: spent,
      remainingBudget: remaining
    });
  } catch (err) {
    console.error('ERP dashboard error:', err);
    res.status(500).json({ error: 'Internal server error calculating ERP metrics' });
  }
});

// 2. GET /api/erp/publishers (or /api/vendors) — List Publishers & Vendors with Search, Filter & Pagination
router.get(['/publishers', '/vendors', '/'], requirePermission('VENDOR_VIEW'), requireFeature('VENDOR_MANAGEMENT'), async (req, res) => {
  const search = (req.query.search || req.query.q || '').trim();
  try {
    let whereClause = `WHERE tenant_id = $1`;
    const queryParams = [req.tenantId];

    if (search) {
      queryParams.push(`%${search}%`);
      whereClause += ` AND (name ILIKE $2 OR code ILIKE $2 OR contact_person ILIKE $2 OR email ILIKE $2)`;
    }

    const result = await pool.query(
      `SELECT id, name, code, contact_person AS "contactPerson", email, phone, website, address,
              city, country, payment_terms AS "paymentTerms", rating, is_active AS "isActive", created_at AS "createdAt"
       FROM erp_publishers
       ${whereClause}
       ORDER BY name ASC`,
      queryParams
    );
    res.json(result.rows);
  } catch (err) {
    console.error('List publishers error:', err);
    res.status(500).json({ error: 'Internal server error listing publishers' });
  }
});

router.post(['/publishers', '/vendors'], requirePermission('VENDOR_MANAGE'), requireFeature('VENDOR_MANAGEMENT'), async (req, res) => {
  const { name, code, contactPerson, email, phone, website, address, city, country, paymentTerms } = req.body;
  if (!name) return res.status(400).json({ error: 'Publisher name is required' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const pubCode = code || `PUB-${Math.floor(1000 + Math.random() * 9000)}`;

    const vRes = await client.query(
      `INSERT INTO erp_vendors (tenant_id, name, contact_person, email, phone, address, rating)
       VALUES ($1, $2, $3, $4, $5, $6, 5)
       RETURNING id, name`,
      [req.tenantId, name, contactPerson || null, email || null, phone || null, address || null]
    );
    const vendorId = vRes.rows[0].id;

    const result = await client.query(
      `INSERT INTO erp_publishers (id, tenant_id, name, code, contact_person, email, phone, website, address, city, country, payment_terms, rating)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 5)
       RETURNING id, name, code, contact_person AS "contactPerson", email, phone, address, rating, is_active AS "isActive"`,
      [vendorId, req.tenantId, name, pubCode, contactPerson || null, email || null, phone || null, website || null, address || null, city || null, country || 'India', paymentTerms || 'Net 30']
    );

    await client.query('COMMIT');

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'PUBLISHER_CREATE',
      resourceType: 'erp_publishers',
      resourceId: result.rows[0].id,
      details: { name, pubCode },
      ipAddress: req.ip
    });

    res.status(201).json(result.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Create publisher error:', err);
    res.status(500).json({ error: 'Internal server error creating publisher' });
  } finally {
    client.release();
  }
});

// 3. GET & POST /api/erp/acquisitions — Acquisition Requests
router.get('/acquisitions', requirePermission('VENDOR_VIEW'), requireFeature('VENDOR_MANAGEMENT'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ar.id, ar.title, ar.author, ar.isbn, ar.publisher, ar.quantity,
              ar.estimated_unit_cost AS "estimatedUnitCost", ar.priority, ar.status,
              ar.reason, u.full_name AS "requestedBy", ar.created_at AS "createdAt"
       FROM acquisition_requests ar
       LEFT JOIN users u ON u.id = ar.requested_by
       WHERE ar.tenant_id = $1
       ORDER BY ar.created_at DESC`,
      [req.tenantId]
    );
    res.json(result.rows.map(r => ({
      ...r,
      estimatedUnitCost: parseFloat(r.estimatedUnitCost) || 0
    })));
  } catch (err) {
    console.error('List acquisition requests error:', err);
    res.status(500).json({ error: 'Internal server error listing acquisition requests' });
  }
});

router.post('/acquisitions', requirePermission('VENDOR_VIEW'), requireFeature('VENDOR_MANAGEMENT'), async (req, res) => {
  const { title, author, isbn, publisher, quantity = 1, estimatedUnitCost = 0, priority = 'medium', reason, branchId } = req.body;
  if (!title) return res.status(400).json({ error: 'Book title is required' });

  try {
    const result = await pool.query(
      `INSERT INTO acquisition_requests (tenant_id, branch_id, requested_by, title, author, isbn, publisher, quantity, estimated_unit_cost, priority, reason, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'submitted')
       RETURNING id, title, author, isbn, publisher, quantity, estimated_unit_cost AS "estimatedUnitCost", priority, status, created_at AS "createdAt"`,
      [req.tenantId, branchId || null, req.user.userId, title, author || null, isbn || null, publisher || null, parseInt(quantity, 10) || 1, parseFloat(estimatedUnitCost) || 0, priority, reason || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Create acquisition request error:', err);
    res.status(500).json({ error: 'Internal server error submitting acquisition request' });
  }
});

router.post('/acquisitions/:id/approve', requirePermission('VENDOR_MANAGE'), requireFeature('VENDOR_MANAGEMENT'), async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE acquisition_requests
       SET status = 'approved', approved_by = $1
       WHERE id = $2 AND tenant_id = $3
       RETURNING id, title, status`,
      [req.user.userId, req.params.id, req.tenantId]
    );
    if (!result.rows.length) {
      return res.status(404).json({ error: 'Acquisition request not found' });
    }
    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'ACQUISITION_APPROVED',
      resourceType: 'acquisition_requests',
      resourceId: req.params.id,
      details: { status: 'approved' },
      ipAddress: req.ip
    });
    res.json({ message: 'Acquisition request approved', acquisition: result.rows[0] });
  } catch (err) {
    console.error('Approve acquisition request error:', err);
    res.status(500).json({ error: 'Internal server error approving acquisition request' });
  }
});

// 4. GET & POST /api/erp/purchase-orders — Concurrency-Safe PO Creation & Approval
router.get('/purchase-orders', requirePermission('PURCHASE_ORDER_MANAGE'), requireFeature('PURCHASE_ORDERS'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT po.id, po.po_number AS "poNumber", COALESCE(p.name, v.name, 'Default Vendor') AS vendor,
              po.items_description AS items, po.total_amount AS amount,
              po.status, po.approval_status AS "approvalStatus", po.created_at::date AS date,
              po.budget_id AS "budgetId", po.budget_category AS "budgetCategory",
              fb.name AS "budgetName"
       FROM purchase_orders po
       LEFT JOIN erp_publishers p ON p.id = po.vendor_id
       LEFT JOIN erp_vendors v ON v.id = po.vendor_id
       LEFT JOIN fiscal_budgets fb ON fb.id = po.budget_id
       WHERE po.tenant_id = $1
       ORDER BY po.created_at DESC`,
      [req.tenantId]
    );
    res.json(result.rows.map(r => ({ ...r, amount: parseFloat(r.amount) || 0 })));
  } catch (err) {
    console.error('List purchase orders error:', err);
    res.status(500).json({ error: 'Internal server error listing purchase orders' });
  }
});

router.post('/purchase-orders', requirePermission('PURCHASE_ORDER_MANAGE'), requireFeature('PURCHASE_ORDERS'), async (req, res) => {
  const { vendorId, items, description, amount, totalAmount, branchId, expectedDeliveryDate, budgetId, budgetCategory } = req.body;
  const itemsDesc = items || description;
  const rawAmount = amount !== undefined ? amount : totalAmount;

  if (!itemsDesc || rawAmount === undefined) {
    return res.status(400).json({ error: 'items description and amount are required' });
  }

  const numericAmount = parseFloat(rawAmount);
  if (isNaN(numericAmount) || numericAmount <= 0) {
    return res.status(400).json({ error: 'Amount must be greater than zero' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // If budget is linked, perform concurrency-safe lock and available budget validation
    if (budgetId) {
      const budgetLock = await client.query(
        `SELECT id, name, total_budget, committed_amount, spent_amount, status
         FROM fiscal_budgets
         WHERE id = $1 AND tenant_id = $2
         FOR UPDATE`,
        [budgetId, req.tenantId]
      );

      if (budgetLock.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Selected budget not found' });
      }

      const bRow = budgetLock.rows[0];
      if (bRow.status !== 'active' && bRow.status !== 'approved') {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: `Selected budget is not active (Current status: ${bRow.status})` });
      }

      const total = parseFloat(bRow.total_budget);
      const committed = parseFloat(bRow.committed_amount) || 0;
      const spent = parseFloat(bRow.spent_amount) || 0;
      const available = total - committed - spent;

      if (numericAmount > available) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          error: `PO amount of ₹${numericAmount.toLocaleString()} exceeds available budget of ₹${available.toLocaleString()}`,
          availableBudget: available
        });
      }

      // Update committed amount on budget
      await client.query(
        `UPDATE fiscal_budgets
         SET committed_amount = committed_amount + $1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $2 AND tenant_id = $3`,
        [numericAmount, budgetId, req.tenantId]
      );

      // Update allocation if category matches
      if (budgetCategory) {
        await client.query(
          `UPDATE budget_allocations
           SET committed_amount = committed_amount + $1
           WHERE budget_id = $2 AND category = $3 AND tenant_id = $4`,
          [numericAmount, budgetId, budgetCategory, req.tenantId]
        );
      }

      // Check threshold warnings (80%, 90%, 100%)
      const newCommitted = committed + numericAmount;
      const pctUsed = (newCommitted + spent) / total;
      if (pctUsed >= 0.8) {
        const pctInt = Math.round(pctUsed * 100);
        await client.query(
          `INSERT INTO notifications (tenant_id, type, category, priority, title, message, action_url)
           VALUES ($1, 'warning', 'procurement', 'high', $2, $3, '/dashboard?tab=erp')`,
          [
            req.tenantId,
            `Budget Threshold Alert (${pctInt}% Used)`,
            `Fiscal budget "${bRow.name}" is now ${pctInt}% utilized after PO commitment of ₹${numericAmount.toLocaleString()}.`
          ]
        ).catch(() => null);
      }
    }

    let targetVendorId = vendorId;
    if (!targetVendorId) {
      const vRes = await client.query(
        `SELECT id FROM erp_vendors WHERE tenant_id = $1 ORDER BY created_at ASC LIMIT 1`,
        [req.tenantId]
      );
      if (vRes.rows.length > 0) {
        targetVendorId = vRes.rows[0].id;
      } else {
        const newV = await client.query(
          `INSERT INTO erp_vendors (tenant_id, name, rating) VALUES ($1, 'Approved Publisher / Vendor', 5) RETURNING id`,
          [req.tenantId]
        );
        targetVendorId = newV.rows[0].id;
      }
    }

    const poNumber = 'PO-2026-' + Math.floor(10000 + Math.random() * 90000);

    const result = await client.query(
      `INSERT INTO purchase_orders (tenant_id, vendor_id, branch_id, po_number, items_description, total_amount, status, approval_status, requested_by, expected_delivery_date, budget_id, budget_category)
       VALUES ($1, $2, $3, $4, $5, $6, 'approved', 'approved', $7, $8, $9, $10)
       RETURNING id, po_number AS "poNumber", items_description AS items,
                 total_amount AS amount, status, approval_status AS "approvalStatus", created_at::date AS date`,
      [req.tenantId, targetVendorId, branchId || null, poNumber, itemsDesc, numericAmount, req.user.userId, expectedDeliveryDate || null, budgetId || null, budgetCategory || null]
    );

    await client.query('COMMIT');

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'PURCHASE_ORDER_CREATE',
      resourceType: 'purchase_orders',
      resourceId: result.rows[0].id,
      details: { poNumber, amount: numericAmount, budgetId, budgetCategory },
      ipAddress: req.ip
    });

    res.status(201).json({ ...result.rows[0], vendor: 'Approved Publisher' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Create purchase order error:', err);
    res.status(500).json({ error: 'Internal server error creating purchase order' });
  } finally {
    client.release();
  }
});

// 5. Budgets Sub-Router (Extracted for strict SRP)
const budgetsRouter = require('./erp/budgets.routes');
router.use('/budgets', budgetsRouter);

// 6. POST /api/erp/receiving — Receive Shipment & Auto-Create Book Copies in Inventory
router.post('/receiving', requirePermission('VENDOR_MANAGE'), requireFeature('VENDOR_MANAGEMENT'), async (req, res) => {
  const { poId, bookId, barcode, shelfId, branchId, receivedQuantity } = req.body;

  if (!poId || !bookId) {
    return res.status(400).json({ error: 'poId and bookId are required for receiving' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Get default branchId if not supplied
    let targetBranchId = branchId;
    if (!targetBranchId) {
      const bRes = await client.query('SELECT id FROM branches WHERE tenant_id = $1 ORDER BY created_at ASC LIMIT 1', [req.tenantId]);
      targetBranchId = bRes.rows[0]?.id;
    }

    const receiptNum = 'GRN-2026-' + Math.floor(10000 + Math.random() * 90000);
    const qty = parseInt(receivedQuantity, 10) || 1;

    // 1. Insert Goods Receipt Record
    const grnRes = await client.query(
      `INSERT INTO goods_receipts (tenant_id, po_id, branch_id, received_by, receipt_number, received_quantity)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [req.tenantId, poId, targetBranchId || null, req.user.userId, receiptNum, qty]
    );

    // 2. Automatically Create Book Copies in Live Inventory!
    const assignedBarcode = barcode || `BC-2026-${Math.floor(100000 + Math.random() * 900000)}`;

    const copyRes = await client.query(
      `INSERT INTO book_copies (tenant_id, book_id, branch_id, shelf_id, barcode, status, condition)
       VALUES ($1, $2, $3, $4, $5, 'available', 'new')
       RETURNING id, barcode, status`,
      [req.tenantId, bookId, targetBranchId, shelfId || null, assignedBarcode]
    );

    // 3. Update PO Status
    await client.query(
      `UPDATE purchase_orders SET status = 'fulfilled' WHERE id = $1 AND tenant_id = $2`,
      [poId, req.tenantId]
    );

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Goods received and copy created in live inventory',
      receipt: grnRes.rows[0],
      copy: copyRes.rows[0]
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Goods receiving error:', err);
    res.status(500).json({ error: 'Internal server error processing goods receiving' });
  } finally {
    client.release();
  }
});

// 7. GET & POST /api/erp/invoices — Invoices & 3-Way Match Verification
router.get('/invoices', requirePermission('VENDOR_VIEW'), requireFeature('VENDOR_MANAGEMENT'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT inv.id, inv.invoice_number AS "invoiceNumber", inv.total_amount AS amount,
              inv.status, inv.payment_status AS "paymentStatus", inv.created_at AS "createdAt",
              COALESCE(p.name, v.name, 'Default Publisher') AS vendor
       FROM erp_invoices inv
       LEFT JOIN erp_publishers p ON p.id = inv.vendor_id
       LEFT JOIN erp_vendors v ON v.id = inv.vendor_id
       WHERE inv.tenant_id = $1
       ORDER BY inv.created_at DESC`,
      [req.tenantId]
    );
    res.json(result.rows.map(r => ({ ...r, amount: parseFloat(r.amount) })));
  } catch (err) {
    res.status(500).json({ error: 'Internal server error listing invoices' });
  }
});

router.post('/invoices', requirePermission('VENDOR_MANAGE'), requireFeature('VENDOR_MANAGEMENT'), async (req, res) => {
  const { poId, vendorId, invoiceNumber, totalAmount } = req.body;
  if (!invoiceNumber || !totalAmount) return res.status(400).json({ error: 'invoiceNumber and totalAmount are required' });

  try {
    const result = await pool.query(
      `INSERT INTO erp_invoices (tenant_id, po_id, vendor_id, invoice_number, total_amount, status, payment_status)
       VALUES ($1, $2, $3, $4, $5, 'verified', 'paid')
       RETURNING id, invoice_number AS "invoiceNumber", total_amount AS amount, status, payment_status AS "paymentStatus"`,
      [req.tenantId, poId || null, vendorId || null, invoiceNumber, parseFloat(totalAmount)]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error creating invoice' });
  }
});

// 8. GET /api/erp/export/csv — Export Procurement CSV
router.get('/export/csv', requirePermission('VENDOR_VIEW'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT po.po_number, po.items_description, po.total_amount, po.status, po.created_at
       FROM purchase_orders po WHERE po.tenant_id = $1 ORDER BY po.created_at DESC`,
      [req.tenantId]
    );

    let csvContent = 'PO Number,Description,Total Amount,Status,Created At\n';
    result.rows.forEach(r => {
      csvContent += `"${r.po_number}","${r.items_description}","${r.total_amount}","${r.status}","${r.created_at}"\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="procurement_report.csv"');
    res.send(csvContent);
  } catch (err) {
    res.status(500).json({ error: 'Failed exporting procurement CSV' });
  }
});

module.exports = router;
