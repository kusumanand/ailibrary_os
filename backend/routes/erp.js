const express = require('express');
const pool = require('../db/pool');
const { authenticate, requireTenant, requirePermission, requireFeature } = require('../middleware/rbac');
const { logAction } = require('../utils/audit');

const router = express.Router();

router.use(authenticate, requireTenant);

// GET /api/erp/vendors — list vendors
router.get('/vendors', requirePermission('VENDOR_VIEW'), requireFeature('VENDOR_MANAGEMENT'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, contact_person AS "contactPerson", email, phone, address, rating
       FROM erp_vendors
       WHERE tenant_id = $1
       ORDER BY name ASC`,
      [req.tenantId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('List vendors error:', err);
    res.status(500).json({ error: 'Internal server error while listing vendors' });
  }
});

// POST /api/erp/vendors — add a new vendor
router.post('/vendors', requirePermission('VENDOR_MANAGE'), requireFeature('VENDOR_MANAGEMENT'), async (req, res) => {
  const { name, contactPerson, email, phone, address } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Vendor name is required' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO erp_vendors (tenant_id, name, contact_person, email, phone, address, rating)
       VALUES ($1, $2, $3, $4, $5, $6, 5)
       RETURNING id, name, contact_person AS "contactPerson", email, phone, address, rating`,
      [req.tenantId, name, contactPerson || null, email || null, phone || null, address || null]
    );

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'VENDOR_CREATE',
      resourceType: 'erp_vendors',
      resourceId: result.rows[0].id,
      details: { name },
      ipAddress: req.ip
    });

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Create vendor error:', err);
    res.status(500).json({ error: 'Internal server error while creating vendor' });
  }
});

// GET /api/erp/purchase-orders — list purchase orders
router.get('/purchase-orders', requirePermission('PURCHASE_ORDER_MANAGE'), requireFeature('PURCHASE_ORDERS'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT po.id, po.po_number AS "poNumber", v.name AS vendor,
              po.items_description AS items, po.total_amount AS amount,
              po.status, po.created_at::date AS date
       FROM purchase_orders po
       JOIN erp_vendors v ON v.id = po.vendor_id
       WHERE po.tenant_id = $1
       ORDER BY po.created_at DESC`,
      [req.tenantId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('List purchase orders error:', err);
    res.status(500).json({ error: 'Internal server error while listing purchase orders' });
  }
});

// POST /api/erp/purchase-orders — create a new purchase order
router.post('/purchase-orders', requirePermission('PURCHASE_ORDER_MANAGE'), requireFeature('PURCHASE_ORDERS'), async (req, res) => {
  const vendorId = req.body.vendorId;
  const items = req.body.items || req.body.description;
  const amount = req.body.amount || req.body.totalAmount;

  if (!vendorId || !items || !amount) {
    return res.status(400).json({ error: 'vendorId, items/description, and amount are required' });
  }

  try {
    const vendorCheck = await pool.query(
      'SELECT id FROM erp_vendors WHERE id = $1 AND tenant_id = $2',
      [vendorId, req.tenantId]
    );
    if (vendorCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Vendor not found' });
    }

    const poNumber = 'PO-' + Math.floor(100000 + Math.random() * 900000);

    const result = await pool.query(
      `INSERT INTO purchase_orders (tenant_id, vendor_id, po_number, items_description, total_amount, status, requested_by)
       VALUES ($1, $2, $3, $4, $5, 'pending_approval', $6)
       RETURNING id, po_number AS "poNumber", items_description AS items,
                 total_amount AS amount, status, created_at::date AS date`,
      [req.tenantId, vendorId, poNumber, items, amount, req.user.userId]
    );

    await logAction({
      tenantId: req.tenantId,
      userId: req.user.userId,
      action: 'PURCHASE_ORDER_CREATE',
      resourceType: 'purchase_orders',
      resourceId: result.rows[0].id,
      details: { poNumber, amount },
      ipAddress: req.ip
    });

    const vendorResult = await pool.query('SELECT name FROM erp_vendors WHERE id = $1', [vendorId]);

    res.status(201).json({ ...result.rows[0], vendor: vendorResult.rows[0].name });
  } catch (err) {
    console.error('Create purchase order error:', err);
    res.status(500).json({ error: 'Internal server error while creating purchase order' });
  }
});

module.exports = router;
