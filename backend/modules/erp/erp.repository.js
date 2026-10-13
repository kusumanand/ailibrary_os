const pool = require('../../db/pool');

/**
 * ErpRepository
 * Single Responsibility: Database queries and transactions for Vendors, Purchase Orders, and Budget.
 */
class ErpRepository {
  async getDashboardMetrics(tenantId, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bId = isUuid ? branchId : null;
    const bFilter = bId ? `AND branch_id = '${bId}'` : '';

    const vendorRes = await pool.query(
      `SELECT
         COUNT(*) AS "totalVendors",
         COUNT(*) FILTER (WHERE is_active = true) AS "activeVendors"
       FROM erp_vendors
       WHERE tenant_id = $1`,
      [tenantId]
    );

    const poRes = await pool.query(
      `SELECT
         COUNT(*) AS "totalPos",
         COUNT(*) FILTER (WHERE status IN ('pending_approval', 'pending')) AS "pendingOrders",
         COUNT(*) FILTER (WHERE status IN ('draft', 'pending_approval', 'pending', 'ordered', 'issued', 'partially_received')) AS "openPos",
         COUNT(*) FILTER (WHERE status IN ('received', 'fulfilled', 'completed') AND (received_at >= date_trunc('month', CURRENT_DATE) OR created_at >= date_trunc('month', CURRENT_DATE))) AS "receivedThisMonth",
         COALESCE(SUM(total_amount) FILTER (WHERE status NOT IN ('cancelled', 'rejected')), 0) AS "committedPoTotal"
       FROM purchase_orders
       WHERE tenant_id = $1 ${bFilter}`,
      [tenantId]
    );

    const budgetRes = await pool.query(
      `SELECT
         total_budget AS "allocatedBudget",
         committed_amount AS "committedBudget",
         spent_amount AS "spentBudget"
       FROM fiscal_budgets
       WHERE tenant_id = $1 AND is_active = true AND status IN ('active', 'approved') ${bFilter}
       ORDER BY created_at DESC LIMIT 1`,
      [tenantId]
    );

    let allocated = parseFloat(budgetRes.rows[0]?.allocatedBudget) || 0.00;
    if (allocated === 0.00) {
      const settRes = await pool.query(
        `SELECT annual_budget FROM tenant_settings WHERE tenant_id = $1`,
        [tenantId]
      );
      allocated = parseFloat(settRes.rows[0]?.annual_budget) || 0.00;
    }

    const committed = Math.max(
      parseFloat(budgetRes.rows[0]?.committedBudget) || 0.00,
      parseFloat(poRes.rows[0]?.committedPoTotal) || 0.00
    );
    const spent = parseFloat(budgetRes.rows[0]?.spentBudget) || 0.00;
    const remaining = Math.max(0, allocated - committed - spent);

    return {
      vendors: {
        total: parseInt(vendorRes.rows[0]?.totalVendors, 10) || 0,
        active: parseInt(vendorRes.rows[0]?.activeVendors, 10) || 0
      },
      purchaseOrders: {
        total: parseInt(poRes.rows[0]?.totalPos, 10) || 0,
        open: parseInt(poRes.rows[0]?.openPos, 10) || 0,
        pending: parseInt(poRes.rows[0]?.pendingOrders, 10) || 0,
        receivedThisMonth: parseInt(poRes.rows[0]?.receivedThisMonth, 10) || 0
      },
      budget: {
        totalBudget: allocated,
        usedBudget: committed + spent,
        committedAmount: committed,
        spentAmount: spent,
        remainingBudget: remaining,
        utilizationPct: allocated > 0 ? Math.min(100, Math.round(((committed + spent) / allocated) * 100)) : 0
      },
      // Backward compatibility aliases
      totalPublishers: parseInt(vendorRes.rows[0]?.totalVendors, 10) || 0,
      activePublishers: parseInt(vendorRes.rows[0]?.activeVendors, 10) || 0,
      totalPos: parseInt(poRes.rows[0]?.totalPos, 10) || 0,
      pendingPos: parseInt(poRes.rows[0]?.pendingOrders, 10) || 0,
      approvedPos: parseInt(poRes.rows[0]?.openPos, 10) || 0,
      receivedPos: parseInt(poRes.rows[0]?.receivedThisMonth, 10) || 0,
      allocatedBudget: allocated,
      committedBudget: committed,
      spentBudget: spent,
      remainingBudget: remaining
    };
  }

  // ==========================================
  // VENDORS
  // ==========================================

  async listVendors(tenantId, options = {}) {
    const search = options.search || (typeof options === 'string' ? options : '');
    const status = options.status || '';
    const page = options.page ? parseInt(options.page, 10) : null;
    const limit = options.limit ? parseInt(options.limit, 10) : null;
    const paginate = options.paginate === true || Boolean(options.page || options.limit);

    let whereClause = `WHERE tenant_id = $1`;
    const queryParams = [tenantId];
    let pIdx = 1;

    if (status && status !== 'all') {
      pIdx++;
      queryParams.push(status === 'active');
      whereClause += ` AND is_active = $${pIdx}`;
    }

    if (search && search.trim()) {
      pIdx++;
      queryParams.push(`%${search.trim()}%`);
      whereClause += ` AND (name ILIKE $${pIdx} OR contact_person ILIKE $${pIdx} OR email ILIKE $${pIdx} OR phone ILIKE $${pIdx} OR tax_id ILIKE $${pIdx})`;
    }

    if (paginate) {
      const countRes = await pool.query(`SELECT COUNT(*) AS total FROM erp_vendors ${whereClause}`, queryParams);
      const total = parseInt(countRes.rows[0]?.total, 10) || 0;
      const parsedPage = Math.max(page || 1, 1);
      const parsedLimit = Math.min(Math.max(limit || 10, 1), 100);
      const offset = (parsedPage - 1) * parsedLimit;
      const totalPages = Math.ceil(total / parsedLimit) || 1;

      const pCount = queryParams.length;
      queryParams.push(parsedLimit, offset);

      const result = await pool.query(
        `SELECT id, name, contact_person AS "contactPerson", email, phone, address,
                tax_id AS "taxId", notes, is_active AS "isActive", rating, created_at AS "createdAt"
         FROM erp_vendors
         ${whereClause}
         ORDER BY name ASC
         LIMIT $${pCount + 1} OFFSET $${pCount + 2}`,
        queryParams
      );

      return {
        data: result.rows,
        pagination: { total, page: parsedPage, limit: parsedLimit, totalPages }
      };
    }

    const result = await pool.query(
      `SELECT id, name, contact_person AS "contactPerson", email, phone, address,
              tax_id AS "taxId", notes, is_active AS "isActive", rating, created_at AS "createdAt"
       FROM erp_vendors
       ${whereClause}
       ORDER BY name ASC`,
      queryParams
    );
    return result.rows;
  }

  async getVendorById(tenantId, id) {
    const res = await pool.query(
      `SELECT id, name, contact_person AS "contactPerson", email, phone, address,
              tax_id AS "taxId", notes, is_active AS "isActive", rating, created_at AS "createdAt"
       FROM erp_vendors WHERE id = $1 AND tenant_id = $2`,
      [id, tenantId]
    );
    return res.rows[0] || null;
  }

  async createVendor(clientOrPool, { tenantId, name, contactPerson, email, phone, address, taxId, notes, isActive = true }) {
    const res = await clientOrPool.query(
      `INSERT INTO erp_vendors (tenant_id, name, contact_person, email, phone, address, tax_id, notes, is_active, rating)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 5)
       RETURNING id, name, contact_person AS "contactPerson", email, phone, address, tax_id AS "taxId", notes, is_active AS "isActive", created_at AS "createdAt"`,
      [tenantId, name, contactPerson || null, email || null, phone || null, address || null, taxId || null, notes || null, isActive]
    );

    // Keep erp_publishers in sync for backward compatibility
    try {
      const v = res.rows[0];
      await clientOrPool.query(
        `INSERT INTO erp_publishers (id, tenant_id, name, code, contact_person, email, phone, address, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, email = EXCLUDED.email, phone = EXCLUDED.phone, is_active = EXCLUDED.is_active`,
        [v.id, tenantId, v.name, `PUB-${v.id.slice(0, 4).toUpperCase()}`, v.contactPerson, v.email, v.phone, v.address, v.isActive]
      );
    } catch (e) {
      // Non-blocking sync
    }

    return res.rows[0];
  }

  async updateVendor(tenantId, id, { name, contactPerson, email, phone, address, taxId, notes, isActive }) {
    const res = await pool.query(
      `UPDATE erp_vendors
       SET name = COALESCE($1, name),
           contact_person = COALESCE($2, contact_person),
           email = COALESCE($3, email),
           phone = COALESCE($4, phone),
           address = COALESCE($5, address),
           tax_id = COALESCE($6, tax_id),
           notes = COALESCE($7, notes),
           is_active = COALESCE($8, is_active),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $9 AND tenant_id = $10
       RETURNING id, name, contact_person AS "contactPerson", email, phone, address, tax_id AS "taxId", notes, is_active AS "isActive", updated_at AS "updatedAt"`,
      [name, contactPerson, email, phone, address, taxId, notes, isActive, id, tenantId]
    );
    return res.rows[0] || null;
  }

  async deleteVendor(tenantId, id) {
    const poCountRes = await pool.query(
      `SELECT COUNT(*) AS count FROM purchase_orders WHERE vendor_id = $1 AND tenant_id = $2`,
      [id, tenantId]
    );
    const count = parseInt(poCountRes.rows[0]?.count, 10) || 0;
    if (count > 0) {
      const err = new Error(`Cannot delete vendor because ${count} purchase orders are linked to it. Please deactivate the vendor instead.`);
      err.status = 400;
      throw err;
    }

    await pool.query(`DELETE FROM erp_publishers WHERE id = $1 AND tenant_id = $2`, [id, tenantId]).catch(() => {});
    const delRes = await pool.query(`DELETE FROM erp_vendors WHERE id = $1 AND tenant_id = $2 RETURNING id`, [id, tenantId]);
    return delRes.rows.length > 0;
  }

  // ==========================================
  // PURCHASE ORDERS
  // ==========================================

  async listPurchaseOrders(tenantId, options = {}) {
    const branchId = options.branchId || null;
    const search = options.search || '';
    const status = options.status || '';
    const page = options.page ? parseInt(options.page, 10) : 1;
    const limit = options.limit ? parseInt(options.limit, 10) : 10;
    const paginate = options.paginate !== false;

    let whereClause = `WHERE po.tenant_id = $1`;
    const params = [tenantId];
    let pCount = 1;

    if (branchId && branchId !== 'all') {
      pCount++;
      params.push(branchId);
      whereClause += ` AND (po.branch_id = $${pCount} OR po.branch_id IS NULL)`;
    }

    if (status && status !== 'all') {
      pCount++;
      params.push(status);
      whereClause += ` AND po.status = $${pCount}`;
    }

    if (search && search.trim()) {
      pCount++;
      params.push(`%${search.trim()}%`);
      whereClause += ` AND (po.po_number ILIKE $${pCount} OR po.items_description ILIKE $${pCount} OR v.name ILIKE $${pCount})`;
    }

    if (paginate) {
      const countRes = await pool.query(
        `SELECT COUNT(*) AS total
         FROM purchase_orders po
         LEFT JOIN erp_vendors v ON v.id = po.vendor_id
         ${whereClause}`,
        params
      );
      const total = parseInt(countRes.rows[0]?.total, 10) || 0;
      const parsedPage = Math.max(page || 1, 1);
      const parsedLimit = Math.min(Math.max(limit || 10, 1), 100);
      const offset = (parsedPage - 1) * parsedLimit;
      const totalPages = Math.ceil(total / parsedLimit) || 1;

      const currCount = params.length;
      params.push(parsedLimit, offset);

      const result = await pool.query(
        `SELECT po.id, po.po_number AS "poNumber", po.vendor_id AS "vendorId",
                COALESCE(v.name, 'Default Vendor') AS vendor,
                v.contact_person AS "vendorContact", v.email AS "vendorEmail", v.phone AS "vendorPhone",
                po.items_description AS items, po.items_json AS "itemsJson",
                COALESCE(po.subtotal, po.total_amount) AS subtotal,
                COALESCE(po.tax_amount, 0.00) AS "taxAmount",
                po.total_amount AS amount, po.status, po.notes,
                po.expected_delivery_date AS "expectedDeliveryDate",
                po.created_at::date AS date, po.created_at AS "createdAt",
                po.received_at AS "receivedAt", po.branch_id AS "branchId",
                br.name AS "branchName", fb.name AS "budgetName"
         FROM purchase_orders po
         LEFT JOIN erp_vendors v ON v.id = po.vendor_id
         LEFT JOIN branches br ON br.id = po.branch_id
         LEFT JOIN fiscal_budgets fb ON fb.id = po.budget_id
         ${whereClause}
         ORDER BY po.created_at DESC
         LIMIT $${currCount + 1} OFFSET $${currCount + 2}`,
        params
      );

      return {
        data: result.rows.map(r => ({
          ...r,
          amount: parseFloat(r.amount) || 0,
          subtotal: parseFloat(r.subtotal) || 0,
          taxAmount: parseFloat(r.taxAmount) || 0,
          itemsJson: Array.isArray(r.itemsJson) ? r.itemsJson : []
        })),
        pagination: { total, page: parsedPage, limit: parsedLimit, totalPages }
      };
    }

    const result = await pool.query(
      `SELECT po.id, po.po_number AS "poNumber", po.vendor_id AS "vendorId",
              COALESCE(v.name, 'Default Vendor') AS vendor,
              po.items_description AS items, po.items_json AS "itemsJson",
              COALESCE(po.subtotal, po.total_amount) AS subtotal,
              COALESCE(po.tax_amount, 0.00) AS "taxAmount",
              po.total_amount AS amount, po.status, po.notes,
              po.expected_delivery_date AS "expectedDeliveryDate",
              po.created_at::date AS date, po.created_at AS "createdAt",
              po.received_at AS "receivedAt", po.branch_id AS "branchId"
       FROM purchase_orders po
       LEFT JOIN erp_vendors v ON v.id = po.vendor_id
       ${whereClause}
       ORDER BY po.created_at DESC`,
      params
    );
    return result.rows.map(r => ({
      ...r,
      amount: parseFloat(r.amount) || 0,
      subtotal: parseFloat(r.subtotal) || 0,
      taxAmount: parseFloat(r.taxAmount) || 0,
      itemsJson: Array.isArray(r.itemsJson) ? r.itemsJson : []
    }));
  }

  async getPurchaseOrderById(tenantId, id) {
    const res = await pool.query(
      `SELECT po.id, po.po_number AS "poNumber", po.vendor_id AS "vendorId",
              COALESCE(v.name, 'Default Vendor') AS vendor,
              v.contact_person AS "vendorContact", v.email AS "vendorEmail", v.phone AS "vendorPhone", v.address AS "vendorAddress", v.tax_id AS "vendorTaxId",
              po.items_description AS items, po.items_json AS "itemsJson",
              COALESCE(po.subtotal, po.total_amount) AS subtotal,
              COALESCE(po.tax_amount, 0.00) AS "taxAmount",
              po.total_amount AS amount, po.status, po.notes,
              po.expected_delivery_date AS "expectedDeliveryDate",
              po.created_at::date AS date, po.created_at AS "createdAt",
              po.received_at AS "receivedAt", po.branch_id AS "branchId",
              br.name AS "branchName", fb.name AS "budgetName", fb.id AS "budgetId"
       FROM purchase_orders po
       LEFT JOIN erp_vendors v ON v.id = po.vendor_id
       LEFT JOIN branches br ON br.id = po.branch_id
       LEFT JOIN fiscal_budgets fb ON fb.id = po.budget_id
       WHERE po.id = $1 AND po.tenant_id = $2`,
      [id, tenantId]
    );
    if (!res.rows[0]) return null;
    const r = res.rows[0];
    return {
      ...r,
      amount: parseFloat(r.amount) || 0,
      subtotal: parseFloat(r.subtotal) || 0,
      taxAmount: parseFloat(r.taxAmount) || 0,
      itemsJson: Array.isArray(r.itemsJson) ? r.itemsJson : []
    };
  }

  async insertPurchaseOrder(client, {
    tenantId, vendorId, branchId, poNumber, itemsDesc, itemsJson = [], subtotal, taxAmount, totalAmount, requestedBy, expectedDeliveryDate, notes, budgetId, status = 'ordered'
  }) {
    const result = await client.query(
      `INSERT INTO purchase_orders (
         tenant_id, vendor_id, branch_id, po_number, items_description, items_json,
         subtotal, tax_amount, total_amount, status, approval_status, requested_by,
         expected_delivery_date, notes, budget_id
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $10, $11, $12, $13, $14)
       RETURNING id, po_number AS "poNumber", items_description AS items, items_json AS "itemsJson",
                 subtotal, tax_amount AS "taxAmount", total_amount AS amount, status,
                 created_at::date AS date, created_at AS "createdAt"`,
      [
        tenantId, vendorId, branchId || null, poNumber, itemsDesc, JSON.stringify(itemsJson),
        subtotal || totalAmount, taxAmount || 0, totalAmount, status, requestedBy,
        expectedDeliveryDate || null, notes || null, budgetId || null
      ]
    );
    return result.rows[0];
  }

  async updatePurchaseOrder(client, { id, tenantId, vendorId, branchId, itemsDesc, itemsJson, subtotal, taxAmount, totalAmount, expectedDeliveryDate, notes, budgetId, status }) {
    const res = await client.query(
      `UPDATE purchase_orders
       SET vendor_id = COALESCE($1, vendor_id),
           branch_id = COALESCE($2, branch_id),
           items_description = COALESCE($3, items_description),
           items_json = COALESCE($4, items_json),
           subtotal = COALESCE($5, subtotal),
           tax_amount = COALESCE($6, tax_amount),
           total_amount = COALESCE($7, total_amount),
           expected_delivery_date = COALESCE($8, expected_delivery_date),
           notes = COALESCE($9, notes),
           budget_id = COALESCE($10, budget_id),
           status = COALESCE($11, status)
       WHERE id = $12 AND tenant_id = $13
       RETURNING id, po_number AS "poNumber", total_amount AS amount, status`,
      [vendorId, branchId, itemsDesc, itemsJson ? JSON.stringify(itemsJson) : null, subtotal, taxAmount, totalAmount, expectedDeliveryDate, notes, budgetId, status, id, tenantId]
    );
    return res.rows[0];
  }

  async updatePoStatus(clientOrPool, poId, tenantId, status) {
    const dateField = (status === 'received' || status === 'fulfilled') ? ', received_at = CURRENT_TIMESTAMP' : (status === 'ordered' ? ', ordered_at = CURRENT_TIMESTAMP' : '');
    return clientOrPool.query(
      `UPDATE purchase_orders
       SET status = $1, approval_status = $1 ${dateField}
       WHERE id = $2 AND tenant_id = $3
       RETURNING id, po_number AS "poNumber", status, total_amount AS amount, budget_id AS "budgetId"`,
      [status, poId, tenantId]
    );
  }

  // ==========================================
  // RECEIVING & INVENTORY
  // ==========================================

  async insertGoodsReceipt(client, { tenantId, poId, branchId, receivedBy, receiptNum, qty, notes }) {
    const res = await client.query(
      `INSERT INTO goods_receipts (tenant_id, po_id, branch_id, received_by, receipt_number, received_quantity, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [tenantId, poId, branchId || null, receivedBy, receiptNum, qty, notes || null]
    );
    return res.rows[0];
  }

  async insertBookCopy(client, { tenantId, bookId, branchId, shelfId, barcode }) {
    const res = await client.query(
      `INSERT INTO book_copies (tenant_id, book_id, branch_id, shelf_id, barcode, status, condition)
       VALUES ($1, $2, $3, $4, $5, 'available', 'new')
       RETURNING id, barcode, status`,
      [tenantId, bookId, branchId, shelfId || null, barcode]
    );
    return res.rows[0];
  }

  async getDefaultBranchId(client, tenantId) {
    const bRes = await client.query(
      'SELECT id FROM branches WHERE tenant_id = $1 ORDER BY created_at ASC LIMIT 1',
      [tenantId]
    );
    return bRes.rows[0]?.id;
  }

  async findTargetVendorId(client, vendorId, tenantId) {
    if (vendorId) return vendorId;

    const vRes = await client.query(
      `SELECT id FROM erp_vendors WHERE tenant_id = $1 ORDER BY created_at ASC LIMIT 1`,
      [tenantId]
    );
    if (vRes.rows.length > 0) return vRes.rows[0].id;

    const newV = await client.query(
      `INSERT INTO erp_vendors (tenant_id, name, rating, is_active) VALUES ($1, 'General Library Supplier', 5, true) RETURNING id`,
      [tenantId]
    );
    return newV.rows[0].id;
  }

  // ==========================================
  // BUDGETS
  // ==========================================

  async lockBudgetForUpdate(client, budgetId, tenantId) {
    const res = await client.query(
      `SELECT id, name, total_budget, committed_amount, spent_amount, status
       FROM fiscal_budgets
       WHERE id = $1 AND tenant_id = $2
       FOR UPDATE`,
      [budgetId, tenantId]
    );
    return res.rows[0] || null;
  }

  async updateBudgetCommittedAmount(client, budgetId, tenantId, amount) {
    return client.query(
      `UPDATE fiscal_budgets
       SET committed_amount = committed_amount + $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND tenant_id = $3`,
      [amount, budgetId, tenantId]
    );
  }

  async updateBudgetSpentAmount(client, budgetId, tenantId, amount) {
    return client.query(
      `UPDATE fiscal_budgets
       SET spent_amount = spent_amount + $1,
           committed_amount = GREATEST(0, committed_amount - $1),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND tenant_id = $3`,
      [amount, budgetId, tenantId]
    );
  }

  async getBudgetSummary(tenantId, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bFilter = isUuid ? `AND branch_id = '${branchId}'` : '';

    const res = await pool.query(
      `SELECT id, name, fiscal_year AS "fiscalYear", currency,
              total_budget AS "totalBudget", committed_amount AS "committedAmount",
              spent_amount AS "spentAmount", status, is_active AS "isActive"
       FROM fiscal_budgets
       WHERE tenant_id = $1 AND is_active = true ${bFilter}
       ORDER BY created_at DESC LIMIT 1`,
      [tenantId]
    );

    let budget = res.rows[0];
    if (!budget) {
      const settRes = await pool.query(`SELECT annual_budget FROM tenant_settings WHERE tenant_id = $1`, [tenantId]);
      const annual = parseFloat(settRes.rows[0]?.annual_budget) || 1000000.00;
      budget = {
        name: 'Annual Library Procurement Budget',
        fiscalYear: '2026-2027',
        currency: 'INR',
        totalBudget: annual,
        committedAmount: 0.00,
        spentAmount: 0.00,
        status: 'active'
      };
    }

    const total = parseFloat(budget.totalBudget) || 0;
    const committed = parseFloat(budget.committedAmount) || 0;
    const spent = parseFloat(budget.spentAmount) || 0;
    const used = committed + spent;
    const remaining = Math.max(0, total - used);
    const utilizationPct = total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0;

    return {
      ...budget,
      totalBudget: total,
      committedAmount: committed,
      spentAmount: spent,
      usedAmount: used,
      remainingBudget: remaining,
      utilizationPct
    };
  }

  async dispatchBudgetAlertNotification(client, { tenantId, pctInt, budgetName, amount }) {
    try {
      await client.query(
        `INSERT INTO notifications (tenant_id, type, category, priority, title, message, action_url)
         VALUES ($1, 'warning', 'procurement', 'high', $2, $3, '/dashboard?tab=erp')`,
        [
          tenantId,
          `Budget Warning: ${pctInt}% Utilized`,
          `Fiscal budget "${budgetName}" is now ${pctInt}% utilized after order commitment of ₹${amount.toLocaleString()}.`
        ]
      );
    } catch (e) {
      // Non-blocking notification
    }
  }

  async getPoRecordsForCsv(tenantId, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bId = isUuid ? branchId : null;
    const bFilter = bId ? `AND po.branch_id = '${bId}'` : '';
    const result = await pool.query(
      `SELECT po.po_number, COALESCE(v.name, 'Default Vendor') AS vendor,
              po.items_description, po.total_amount, po.status, po.created_at
       FROM purchase_orders po
       LEFT JOIN erp_vendors v ON v.id = po.vendor_id
       WHERE po.tenant_id = $1 ${bFilter}
       ORDER BY po.created_at DESC`,
      [tenantId]
    );
    return result.rows;
  }
}

module.exports = new ErpRepository();
