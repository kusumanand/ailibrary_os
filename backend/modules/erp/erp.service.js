const pool = require('../../db/pool');
const { logAction } = require('../../utils/audit');
const repository = require('./erp.repository');

/**
 * ErpService
 * Single Responsibility: Business logic, validations, budget concurrency and inventory receiving for Procurement.
 */
class ErpService {
  async getDashboard(tenantId, branchId = null) {
    return repository.getDashboardMetrics(tenantId, branchId);
  }

  // ==========================================
  // VENDORS
  // ==========================================

  async listVendors(tenantId, options = {}) {
    return repository.listVendors(tenantId, options);
  }

  async getVendorById(tenantId, id) {
    const vendor = await repository.getVendorById(tenantId, id);
    if (!vendor) {
      const err = new Error('Vendor not found');
      err.status = 404;
      throw err;
    }
    return vendor;
  }

  async createVendor({
    tenantId, userId, ipAddress, name, contactPerson, email, phone, address, taxId, notes, isActive = true
  }) {
    if (!name || !name.trim()) {
      const error = new Error('Vendor name is required');
      error.status = 400;
      throw error;
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const vendor = await repository.createVendor(client, {
        tenantId,
        name: name.trim(),
        contactPerson: contactPerson?.trim() || null,
        email: email?.trim() || null,
        phone: phone?.trim() || null,
        address: address?.trim() || null,
        taxId: taxId?.trim() || null,
        notes: notes?.trim() || null,
        isActive: isActive !== false
      });

      await client.query('COMMIT');

      await logAction({
        tenantId,
        userId,
        action: 'VENDOR_CREATE',
        module: 'procurement',
        resourceType: 'erp_vendors',
        resourceId: vendor.id,
        severity: 'INFO',
        status: 'success',
        details: { name: vendor.name },
        ipAddress
      });

      return vendor;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async updateVendor({
    tenantId, userId, ipAddress, id, name, contactPerson, email, phone, address, taxId, notes, isActive
  }) {
    if (name !== undefined && !name.trim()) {
      const error = new Error('Vendor name cannot be empty');
      error.status = 400;
      throw error;
    }

    const updated = await repository.updateVendor(tenantId, id, {
      name: name?.trim(),
      contactPerson: contactPerson?.trim(),
      email: email?.trim(),
      phone: phone?.trim(),
      address: address?.trim(),
      taxId: taxId?.trim(),
      notes: notes?.trim(),
      isActive
    });

    if (!updated) {
      const error = new Error('Vendor not found');
      error.status = 404;
      throw error;
    }

    await logAction({
      tenantId,
      userId,
      action: 'VENDOR_UPDATE',
      module: 'procurement',
      resourceType: 'erp_vendors',
      resourceId: id,
      severity: 'INFO',
      status: 'success',
      details: { name: updated.name },
      ipAddress
    });

    return updated;
  }

  async deleteVendor({ tenantId, userId, ipAddress, id }) {
    await repository.deleteVendor(tenantId, id);

    await logAction({
      tenantId,
      userId,
      action: 'VENDOR_DELETE',
      module: 'procurement',
      resourceType: 'erp_vendors',
      resourceId: id,
      severity: 'WARNING',
      status: 'success',
      details: { id },
      ipAddress
    });

    return { message: 'Vendor deleted successfully' };
  }

  // Backward compatibility alias for publisher directory tests
  async listPublishers(tenantId, options = {}) {
    return this.listVendors(tenantId, options);
  }

  async createPublisher(params) {
    return this.createVendor(params);
  }

  // ==========================================
  // PURCHASE ORDERS
  // ==========================================

  async listPurchaseOrders(tenantId, options = {}) {
    return repository.listPurchaseOrders(tenantId, options);
  }

  async getPurchaseOrderById(tenantId, id) {
    const po = await repository.getPurchaseOrderById(tenantId, id);
    if (!po) {
      const err = new Error('Purchase order not found');
      err.status = 404;
      throw err;
    }
    return po;
  }

  async createPurchaseOrder({
    tenantId, userId, ipAddress, vendorId, branchId, items, itemsJson,
    description, amount, totalAmount, subtotal, taxAmount,
    expectedDeliveryDate, notes, budgetId, status = 'ordered'
  }) {
    let lineItems = Array.isArray(itemsJson) ? itemsJson : [];
    let calcSubtotal = parseFloat(subtotal) || 0;
    let calcTax = parseFloat(taxAmount) || 0;
    let finalAmount = parseFloat(amount !== undefined ? amount : totalAmount);

    if (lineItems.length > 0) {
      calcSubtotal = lineItems.reduce((acc, item) => acc + ((parseFloat(item.quantity) || 1) * (parseFloat(item.unitPrice) || 0)), 0);
      calcTax = lineItems.reduce((acc, item) => acc + (parseFloat(item.taxAmount) || 0), 0);
      finalAmount = calcSubtotal + calcTax;
    }

    const itemsDesc = items || description || (lineItems.length > 0 ? lineItems.map(i => `${i.quantity}x ${i.title}`).join(', ') : 'Procurement Order');

    if (!itemsDesc || isNaN(finalAmount) || finalAmount <= 0) {
      const error = new Error('Valid order items and a total amount greater than zero are required');
      error.status = 400;
      throw error;
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Check budget restrictions
      const settingsRes = await client.query(
        `SELECT strict_budget_lock, auto_encumber_funds, annual_budget FROM tenant_settings WHERE tenant_id = $1`,
        [tenantId]
      );
      const tenantSettings = settingsRes.rows[0] || {};
      const strictBudgetLock = tenantSettings.strict_budget_lock !== false;
      const autoEncumber = tenantSettings.auto_encumber_funds !== false;

      let targetBudgetId = budgetId || null;

      // Lock and evaluate active budget
      const activeBudgetRes = await client.query(
        `SELECT id, name, total_budget, committed_amount, spent_amount, status
         FROM fiscal_budgets
         WHERE tenant_id = $1 AND is_active = true AND status IN ('active', 'approved')
         ORDER BY created_at DESC LIMIT 1
         FOR UPDATE`,
        [tenantId]
      );

      if (activeBudgetRes.rows.length > 0) {
        const bRow = activeBudgetRes.rows[0];
        targetBudgetId = bRow.id;
        const total = parseFloat(bRow.total_budget);
        const committed = parseFloat(bRow.committed_amount) || 0;
        const spent = parseFloat(bRow.spent_amount) || 0;
        const available = total - committed - spent;

        if (strictBudgetLock && finalAmount > available) {
          await client.query('ROLLBACK');
          const error = new Error(`PO amount of ₹${finalAmount.toLocaleString()} exceeds available budget of ₹${available.toLocaleString()}`);
          error.status = 400;
          error.availableBudget = available;
          throw error;
        }

        if (autoEncumber && status !== 'draft') {
          await repository.updateBudgetCommittedAmount(client, targetBudgetId, tenantId, finalAmount);
        }

        const newCommitted = committed + (autoEncumber ? finalAmount : 0);
        const pctUsed = (newCommitted + spent) / (total || 1);
        if (pctUsed >= 0.8) {
          await repository.dispatchBudgetAlertNotification(client, {
            tenantId,
            pctInt: Math.round(pctUsed * 100),
            budgetName: bRow.name,
            amount: finalAmount
          });
        }
      } else if (tenantSettings.annual_budget && parseFloat(tenantSettings.annual_budget) > 0) {
        const total = parseFloat(tenantSettings.annual_budget);
        const poCommitted = await client.query(
          `SELECT COALESCE(SUM(total_amount), 0) AS committed
           FROM purchase_orders
           WHERE tenant_id = $1 AND status NOT IN ('cancelled', 'rejected')`,
          [tenantId]
        );
        const committed = parseFloat(poCommitted.rows[0]?.committed) || 0;
        const available = total - committed;

        if (strictBudgetLock && finalAmount > available) {
          await client.query('ROLLBACK');
          const error = new Error(`PO amount of ₹${finalAmount.toLocaleString()} exceeds available budget of ₹${available.toLocaleString()}`);
          error.status = 400;
          error.availableBudget = available;
          throw error;
        }
      }

      const targetVendorId = await repository.findTargetVendorId(client, vendorId, tenantId);
      const poNumber = 'PO-2026-' + Math.floor(10000 + Math.random() * 90000);

      const po = await repository.insertPurchaseOrder(client, {
        tenantId,
        vendorId: targetVendorId,
        branchId: branchId || null,
        poNumber,
        itemsDesc,
        itemsJson: lineItems,
        subtotal: calcSubtotal || finalAmount,
        taxAmount: calcTax,
        totalAmount: finalAmount,
        requestedBy: userId,
        expectedDeliveryDate,
        notes,
        budgetId: targetBudgetId,
        status: status || 'ordered'
      });

      await client.query('COMMIT');

      await logAction({
        tenantId,
        branchId: branchId || null,
        userId,
        action: 'PURCHASE_ORDER_CREATE',
        module: 'procurement',
        resourceType: 'purchase_orders',
        resourceId: po.id,
        severity: 'INFO',
        status: 'success',
        details: { poNumber, amount: finalAmount },
        ipAddress
      });

      return { ...po, vendor: 'Registered Vendor' };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async updatePoStatus({ tenantId, userId, ipAddress, id, status }) {
    const validStatuses = ['draft', 'pending_approval', 'ordered', 'partially_received', 'received', 'cancelled'];
    if (!validStatuses.includes(status)) {
      const err = new Error(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
      err.status = 400;
      throw err;
    }

    const updated = await repository.updatePoStatus(pool, id, tenantId, status);
    if (!updated.rows[0]) {
      const err = new Error('Purchase order not found');
      err.status = 404;
      throw err;
    }

    await logAction({
      tenantId,
      userId,
      action: 'PURCHASE_ORDER_STATUS_CHANGE',
      module: 'procurement',
      resourceType: 'purchase_orders',
      resourceId: id,
      severity: 'INFO',
      status: 'success',
      details: { status },
      ipAddress
    });

    return updated.rows[0];
  }

  // ==========================================
  // RECEIVING
  // ==========================================

  async receiveShipment({
    tenantId, userId, ipAddress, poId, bookId, barcode, shelfId, branchId, receivedQuantity = 1, notes
  }) {
    if (!poId) {
      const error = new Error('Purchase order ID (poId) is required for receiving');
      error.status = 400;
      throw error;
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const poRes = await client.query(
        `SELECT id, po_number, total_amount, budget_id, status, items_json
         FROM purchase_orders WHERE id = $1 AND tenant_id = $2 FOR UPDATE`,
        [poId, tenantId]
      );
      const po = poRes.rows[0];
      if (!po) {
        await client.query('ROLLBACK');
        const err = new Error('Purchase order not found');
        err.status = 404;
        throw err;
      }

      let targetBranchId = branchId;
      if (!targetBranchId) {
        targetBranchId = await repository.getDefaultBranchId(client, tenantId);
      }

      const receiptNum = 'GRN-2026-' + Math.floor(10000 + Math.random() * 90000);
      const qty = parseInt(receivedQuantity, 10) || 1;

      const receipt = await repository.insertGoodsReceipt(client, {
        tenantId,
        poId,
        branchId: targetBranchId,
        receivedBy: userId,
        receiptNum,
        qty,
        notes
      });

      // If bookId is provided, auto-generate physical copy in inventory
      let copy = null;
      let targetBookId = bookId;
      if (!targetBookId && Array.isArray(po.items_json) && po.items_json.length > 0) {
        targetBookId = po.items_json[0]?.bookId || po.items_json[0]?.id;
      }

      if (targetBookId) {
        const assignedBarcode = barcode || `BC-2026-${Math.floor(100000 + Math.random() * 900000)}`;
        copy = await repository.insertBookCopy(client, {
          tenantId,
          bookId: targetBookId,
          branchId: targetBranchId,
          shelfId: shelfId || null,
          barcode: assignedBarcode
        });
      }

      // Update PO status to received
      await repository.updatePoStatus(client, poId, tenantId, 'received');

      // Update Budget spent amount and release committed
      if (po.budget_id) {
        await repository.updateBudgetSpentAmount(client, po.budget_id, tenantId, parseFloat(po.total_amount) || 0);
      }

      await client.query('COMMIT');

      await logAction({
        tenantId,
        branchId: targetBranchId,
        userId,
        action: 'GOODS_RECEIVE',
        module: 'procurement',
        resourceType: 'purchase_orders',
        resourceId: poId,
        severity: 'INFO',
        status: 'success',
        details: { receiptNum, qty, bookId: targetBookId, copyId: copy?.id },
        ipAddress
      });

      return {
        message: 'Goods received and physical book copies recorded in inventory',
        receipt,
        copy
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  // ==========================================
  // BUDGET
  // ==========================================

  async getBudgetSummary(tenantId, branchId = null) {
    return repository.getBudgetSummary(tenantId, branchId);
  }

  async exportCsv(tenantId, branchId = null) {
    const rows = await repository.getPoRecordsForCsv(tenantId, branchId);
    let csvContent = 'PO Number,Vendor,Items,Total Amount,Status,Created At\n';
    rows.forEach(r => {
      csvContent += `"${r.po_number}","${r.vendor}","${r.items_description || ''}","${r.total_amount}","${r.status}","${r.created_at}"\n`;
    });
    return csvContent;
  }
}

module.exports = new ErpService();
