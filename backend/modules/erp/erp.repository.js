const pool = require('../../db/pool');

/**
 * ErpRepository
 * Single Responsibility: Pure SQL database interactions for ERP & Procurement Engine.
 */
class ErpRepository {
  async getDashboardMetrics(tenantId, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bId = isUuid ? branchId : null;
    const bFilter = bId ? `AND branch_id = '${bId}'` : '';

    const pubRes = await pool.query(
      `SELECT
         COUNT(*) AS "totalPublishers",
         COUNT(*) FILTER (WHERE is_active = true) AS "activePublishers"
       FROM erp_vendors
       WHERE tenant_id = $1`,
      [tenantId]
    );

    const poRes = await pool.query(
      `SELECT
         COUNT(*) AS "totalPos",
         COUNT(*) FILTER (WHERE status = 'pending_approval') AS "pendingPos",
         COUNT(*) FILTER (WHERE status = 'approved') AS "approvedPos",
         COUNT(*) FILTER (WHERE status = 'received' OR status = 'fully_received') AS "receivedPos",
         COALESCE(SUM(total_amount), 0) AS "committedPoTotal"
       FROM purchase_orders
       WHERE tenant_id = $1 ${bFilter}`,
      [tenantId]
    );

    const acqRes = await pool.query(
      `SELECT COUNT(*) AS "pendingRequests"
       FROM acquisition_requests
       WHERE tenant_id = $1 AND status = 'submitted' ${bFilter}`,
      [tenantId]
    );

    const budgetRes = await pool.query(
      `SELECT
         COALESCE(SUM(total_budget), 1000000.00) AS "allocatedBudget",
         COALESCE(SUM(committed_amount), 0.00) AS "committedBudget",
         COALESCE(SUM(spent_amount), 0.00) AS "spentBudget"
       FROM fiscal_budgets
       WHERE tenant_id = $1 ${bFilter}`,
      [tenantId]
    );

    return {
      pub: pubRes.rows[0],
      po: poRes.rows[0],
      acq: acqRes.rows[0],
      budget: budgetRes.rows[0]
    };
  }

  async listPublishers(tenantId, options = {}) {
    const search = typeof options === 'string' ? options : (options.search || '');
    const page = typeof options === 'object' ? options.page : undefined;
    const limit = typeof options === 'object' ? options.limit : undefined;
    const paginate = typeof options === 'object' ? (options.paginate || Boolean(page || limit)) : false;

    let whereClause = `WHERE tenant_id = $1`;
    const queryParams = [tenantId];

    if (search && search.trim()) {
      queryParams.push(`%${search.trim()}%`);
      whereClause += ` AND (name ILIKE $2 OR code ILIKE $2 OR contact_person ILIKE $2 OR email ILIKE $2)`;
    }

    if (paginate) {
      const countRes = await pool.query(`SELECT COUNT(*) AS total FROM erp_publishers ${whereClause}`, queryParams);
      const total = parseInt(countRes.rows[0]?.total, 10) || 0;
      const parsedPage = Math.max(parseInt(page, 10) || 1, 1);
      const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100);
      const offset = (parsedPage - 1) * parsedLimit;
      const totalPages = Math.ceil(total / parsedLimit) || 1;

      const pCount = queryParams.length;
      queryParams.push(parsedLimit, offset);

      const result = await pool.query(
        `SELECT id, name, code, contact_person AS "contactPerson", email, phone, website, address,
                city, country, payment_terms AS "paymentTerms", rating, is_active AS "isActive", created_at AS "createdAt"
         FROM erp_publishers
         ${whereClause}
         ORDER BY name ASC
         LIMIT $${pCount + 1} OFFSET $${pCount + 2}`,
        queryParams
      );

      return {
        data: result.rows,
        pagination: {
          total,
          page: parsedPage,
          limit: parsedLimit,
          totalPages
        }
      };
    }

    const result = await pool.query(
      `SELECT id, name, code, contact_person AS "contactPerson", email, phone, website, address,
              city, country, payment_terms AS "paymentTerms", rating, is_active AS "isActive", created_at AS "createdAt"
       FROM erp_publishers
       ${whereClause}
       ORDER BY name ASC`,
      queryParams
    );
    return result.rows;
  }

  async createVendorAndPublisher(client, {
    tenantId, name, contactPerson, email, phone, website, address, city, country, paymentTerms, pubCode
  }) {
    const vRes = await client.query(
      `INSERT INTO erp_vendors (tenant_id, name, contact_person, email, phone, address, rating)
       VALUES ($1, $2, $3, $4, $5, $6, 5)
       RETURNING id, name`,
      [tenantId, name, contactPerson || null, email || null, phone || null, address || null]
    );
    const vendorId = vRes.rows[0].id;

    const result = await client.query(
      `INSERT INTO erp_publishers (id, tenant_id, name, code, contact_person, email, phone, website, address, city, country, payment_terms, rating)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 5)
       RETURNING id, name, code, contact_person AS "contactPerson", email, phone, address, rating, is_active AS "isActive"`,
      [vendorId, tenantId, name, pubCode, contactPerson || null, email || null, phone || null, website || null, address || null, city || null, country || 'India', paymentTerms || 'Net 30']
    );

    return result.rows[0];
  }

  async listAcquisitions(tenantId, branchId = null) {
    let whereClause = `WHERE ar.tenant_id = $1`;
    const params = [tenantId];
    if (branchId) {
      params.push(branchId);
      whereClause += ` AND ar.branch_id = $2`;
    }

    const result = await pool.query(
      `SELECT ar.id, ar.title, ar.author, ar.isbn, ar.publisher, ar.quantity,
              ar.estimated_unit_cost AS "estimatedUnitCost", ar.priority, ar.status,
              ar.reason, u.full_name AS "requestedBy", ar.created_at AS "createdAt"
       FROM acquisition_requests ar
       LEFT JOIN users u ON u.id = ar.requested_by
       ${whereClause}
       ORDER BY ar.created_at DESC`,
      params
    );
    return result.rows.map(r => ({
      ...r,
      estimatedUnitCost: parseFloat(r.estimatedUnitCost) || 0
    }));
  }

  async createAcquisition(tenantId, {
    branchId, requestedBy, title, author, isbn, publisher, quantity, estimatedUnitCost, priority, reason
  }) {
    const result = await pool.query(
      `INSERT INTO acquisition_requests (tenant_id, branch_id, requested_by, title, author, isbn, publisher, quantity, estimated_unit_cost, priority, reason, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'submitted')
       RETURNING id, title, author, isbn, publisher, quantity, estimated_unit_cost AS "estimatedUnitCost", priority, status, created_at AS "createdAt"`,
      [tenantId, branchId || null, requestedBy, title, author || null, isbn || null, publisher || null, quantity, estimatedUnitCost, priority, reason || null]
    );
    return result.rows[0];
  }

  async approveAcquisition(tenantId, id, approvedBy) {
    const result = await pool.query(
      `UPDATE acquisition_requests
       SET status = 'approved', approved_by = $1
       WHERE id = $2 AND tenant_id = $3
       RETURNING id, title, status`,
      [approvedBy, id, tenantId]
    );
    return result.rows[0] || null;
  }

  async listPurchaseOrders(tenantId, options = {}) {
    const branchId = typeof options === 'string' ? options : (options.branchId || null);
    const search = typeof options === 'object' ? (options.search || '') : '';
    const status = typeof options === 'object' ? (options.status || '') : '';
    const page = typeof options === 'object' ? options.page : undefined;
    const limit = typeof options === 'object' ? options.limit : undefined;
    const paginate = typeof options === 'object' ? (options.paginate || Boolean(page || limit)) : false;

    let whereClause = `WHERE po.tenant_id = $1`;
    const params = [tenantId];
    let pCount = 1;

    if (branchId && branchId !== 'all') {
      pCount++;
      params.push(branchId);
      whereClause += ` AND po.branch_id = $${pCount}`;
    }

    if (status && status !== 'all') {
      pCount++;
      params.push(status);
      whereClause += ` AND po.status = $${pCount}`;
    }

    if (search && search.trim()) {
      pCount++;
      params.push(`%${search.trim()}%`);
      whereClause += ` AND (po.po_number ILIKE $${pCount} OR po.items_description ILIKE $${pCount} OR COALESCE(p.name, v.name) ILIKE $${pCount})`;
    }

    if (paginate) {
      const countRes = await pool.query(
        `SELECT COUNT(*) AS total
         FROM purchase_orders po
         LEFT JOIN erp_publishers p ON p.id = po.vendor_id
         LEFT JOIN erp_vendors v ON v.id = po.vendor_id
         ${whereClause}`,
        params
      );
      const total = parseInt(countRes.rows[0]?.total, 10) || 0;
      const parsedPage = Math.max(parseInt(page, 10) || 1, 1);
      const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100);
      const offset = (parsedPage - 1) * parsedLimit;
      const totalPages = Math.ceil(total / parsedLimit) || 1;

      const currCount = params.length;
      params.push(parsedLimit, offset);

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
         ${whereClause}
         ORDER BY po.created_at DESC
         LIMIT $${currCount + 1} OFFSET $${currCount + 2}`,
        params
      );

      return {
        data: result.rows.map(r => ({ ...r, amount: parseFloat(r.amount) || 0 })),
        pagination: {
          total,
          page: parsedPage,
          limit: parsedLimit,
          totalPages
        }
      };
    }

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
       ${whereClause}
       ORDER BY po.created_at DESC`,
      params
    );
    return result.rows.map(r => ({ ...r, amount: parseFloat(r.amount) || 0 }));
  }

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

  async updateBudgetAllocationCommittedAmount(client, budgetId, category, tenantId, amount) {
    return client.query(
      `UPDATE budget_allocations
       SET committed_amount = committed_amount + $1
       WHERE budget_id = $2 AND category = $3 AND tenant_id = $4`,
      [amount, budgetId, category, tenantId]
    );
  }

  async dispatchBudgetAlertNotification(client, { tenantId, pctInt, budgetName, amount }) {
    try {
      await client.query(
        `INSERT INTO notifications (tenant_id, type, category, priority, title, message, action_url)
         VALUES ($1, 'warning', 'procurement', 'high', $2, $3, '/dashboard?tab=erp')`,
        [
          tenantId,
          `Budget Threshold Alert (${pctInt}% Used)`,
          `Fiscal budget "${budgetName}" is now ${pctInt}% utilized after PO commitment of ₹${amount.toLocaleString()}.`
        ]
      );
    } catch (e) {
      // Non-critical alert failure
    }
  }

  async findTargetVendorId(client, vendorId, tenantId) {
    if (vendorId) return vendorId;

    const vRes = await client.query(
      `SELECT id FROM erp_vendors WHERE tenant_id = $1 ORDER BY created_at ASC LIMIT 1`,
      [tenantId]
    );
    if (vRes.rows.length > 0) {
      return vRes.rows[0].id;
    }

    const newV = await client.query(
      `INSERT INTO erp_vendors (tenant_id, name, rating) VALUES ($1, 'Approved Publisher / Vendor', 5) RETURNING id`,
      [tenantId]
    );
    return newV.rows[0].id;
  }

  async insertPurchaseOrder(client, {
    tenantId, vendorId, branchId, poNumber, itemsDesc, numericAmount, requestedBy, expectedDeliveryDate, budgetId, budgetCategory
  }) {
    const result = await client.query(
      `INSERT INTO purchase_orders (tenant_id, vendor_id, branch_id, po_number, items_description, total_amount, status, approval_status, requested_by, expected_delivery_date, budget_id, budget_category)
       VALUES ($1, $2, $3, $4, $5, $6, 'approved', 'approved', $7, $8, $9, $10)
       RETURNING id, po_number AS "poNumber", items_description AS items,
                 total_amount AS amount, status, approval_status AS "approvalStatus", created_at::date AS date`,
      [tenantId, vendorId, branchId || null, poNumber, itemsDesc, numericAmount, requestedBy, expectedDeliveryDate || null, budgetId || null, budgetCategory || null]
    );
    return result.rows[0];
  }

  async getDefaultBranchId(client, tenantId) {
    const bRes = await client.query(
      'SELECT id FROM branches WHERE tenant_id = $1 ORDER BY created_at ASC LIMIT 1',
      [tenantId]
    );
    return bRes.rows[0]?.id;
  }

  async insertGoodsReceipt(client, { tenantId, poId, branchId, receivedBy, receiptNum, qty }) {
    const res = await client.query(
      `INSERT INTO goods_receipts (tenant_id, po_id, branch_id, received_by, receipt_number, received_quantity)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [tenantId, poId, branchId || null, receivedBy, receiptNum, qty]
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

  async updatePoStatus(client, poId, tenantId, status) {
    return client.query(
      `UPDATE purchase_orders SET status = $1 WHERE id = $2 AND tenant_id = $3`,
      [status, poId, tenantId]
    );
  }

  async listInvoices(tenantId) {
    const result = await pool.query(
      `SELECT inv.id, inv.invoice_number AS "invoiceNumber", inv.total_amount AS amount,
              inv.status, inv.payment_status AS "paymentStatus", inv.created_at AS "createdAt",
              COALESCE(p.name, v.name, 'Default Publisher') AS vendor
       FROM erp_invoices inv
       LEFT JOIN erp_publishers p ON p.id = inv.vendor_id
       LEFT JOIN erp_vendors v ON v.id = inv.vendor_id
       WHERE inv.tenant_id = $1
       ORDER BY inv.created_at DESC`,
      [tenantId]
    );
    return result.rows.map(r => ({ ...r, amount: parseFloat(r.amount) }));
  }

  async createInvoice(tenantId, { poId, vendorId, invoiceNumber, totalAmount }) {
    const result = await pool.query(
      `INSERT INTO erp_invoices (tenant_id, po_id, vendor_id, invoice_number, total_amount, status, payment_status)
       VALUES ($1, $2, $3, $4, $5, 'verified', 'paid')
       RETURNING id, invoice_number AS "invoiceNumber", total_amount AS amount, status, payment_status AS "paymentStatus"`,
      [tenantId, poId || null, vendorId || null, invoiceNumber, parseFloat(totalAmount)]
    );
    return result.rows[0];
  }

  async getPoRecordsForCsv(tenantId) {
    const result = await pool.query(
      `SELECT po.po_number, po.items_description, po.total_amount, po.status, po.created_at
       FROM purchase_orders po WHERE po.tenant_id = $1 ORDER BY po.created_at DESC`,
      [tenantId]
    );
    return result.rows;
  }
}

module.exports = new ErpRepository();
