const pool = require('../../db/pool');
const { logAction } = require('../../utils/audit');
const repository = require('./erp.repository');

/**
 * ErpService
 * Single Responsibility: Business logic, validation, transactions, budget concurrency rules, and audit logging for ERP.
 */
class ErpService {
  async getDashboard(tenantId, branchId = null) {
    const { pub, po, acq, budget } = await repository.getDashboardMetrics(tenantId, branchId);

    const allocated = parseFloat(budget.allocatedBudget) || 1000000.00;
    const committed = parseFloat(po.committedPoTotal) || parseFloat(budget.committedBudget) || 0.00;
    const spent = parseFloat(budget.spentBudget) || 0.00;
    const remaining = Math.max(0, allocated - committed - spent);

    return {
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
    };
  }

  async listPublishers(tenantId, options = {}) {
    return repository.listPublishers(tenantId, options);
  }

  async createPublisher({
    tenantId, userId, ipAddress, name, code, contactPerson, email, phone, website, address, city, country, paymentTerms
  }) {
    if (!name) {
      const error = new Error('Publisher name is required');
      error.status = 400;
      throw error;
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const pubCode = code || `PUB-${Math.floor(1000 + Math.random() * 9000)}`;

      const publisher = await repository.createVendorAndPublisher(client, {
        tenantId,
        name,
        contactPerson,
        email,
        phone,
        website,
        address,
        city,
        country,
        paymentTerms,
        pubCode
      });

      await client.query('COMMIT');

      await logAction({
        tenantId,
        userId,
        action: 'PUBLISHER_CREATE',
        resourceType: 'erp_publishers',
        resourceId: publisher.id,
        details: { name, pubCode },
        ipAddress
      });

      return publisher;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async listAcquisitions(tenantId, branchId = null) {
    return repository.listAcquisitions(tenantId, branchId);
  }

  async createAcquisition({
    tenantId, userId, title, author, isbn, publisher, quantity, estimatedUnitCost, priority, reason, branchId
  }) {
    if (!title) {
      const error = new Error('Book title is required');
      error.status = 400;
      throw error;
    }

    return repository.createAcquisition(tenantId, {
      branchId,
      requestedBy: userId,
      title,
      author,
      isbn,
      publisher,
      quantity: parseInt(quantity, 10) || 1,
      estimatedUnitCost: parseFloat(estimatedUnitCost) || 0,
      priority: priority || 'medium',
      reason
    });
  }

  async approveAcquisition({ tenantId, userId, ipAddress, id }) {
    const acquisition = await repository.approveAcquisition(tenantId, id, userId);
    if (!acquisition) {
      const error = new Error('Acquisition request not found');
      error.status = 404;
      throw error;
    }

    await logAction({
      tenantId,
      userId,
      action: 'ACQUISITION_APPROVED',
      resourceType: 'acquisition_requests',
      resourceId: id,
      details: { status: 'approved' },
      ipAddress
    });

    return { message: 'Acquisition request approved', acquisition };
  }

  async listPurchaseOrders(tenantId, options = {}) {
    return repository.listPurchaseOrders(tenantId, options);
  }

  async createPurchaseOrder({
    tenantId, userId, ipAddress, vendorId, items, description, amount, totalAmount, branchId, expectedDeliveryDate, budgetId, budgetCategory
  }) {
    const itemsDesc = items || description;
    const rawAmount = amount !== undefined ? amount : totalAmount;

    if (!itemsDesc || rawAmount === undefined) {
      const error = new Error('items description and amount are required');
      error.status = 400;
      throw error;
    }

    const numericAmount = parseFloat(rawAmount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      const error = new Error('Amount must be greater than zero');
      error.status = 400;
      throw error;
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      if (budgetId) {
        const bRow = await repository.lockBudgetForUpdate(client, budgetId, tenantId);
        if (!bRow) {
          await client.query('ROLLBACK');
          const error = new Error('Selected budget not found');
          error.status = 404;
          throw error;
        }

        if (bRow.status !== 'active' && bRow.status !== 'approved') {
          await client.query('ROLLBACK');
          const error = new Error(`Selected budget is not active (Current status: ${bRow.status})`);
          error.status = 400;
          throw error;
        }

        const total = parseFloat(bRow.total_budget);
        const committed = parseFloat(bRow.committed_amount) || 0;
        const spent = parseFloat(bRow.spent_amount) || 0;
        const available = total - committed - spent;

        if (numericAmount > available) {
          await client.query('ROLLBACK');
          const error = new Error(`PO amount of ₹${numericAmount.toLocaleString()} exceeds available budget of ₹${available.toLocaleString()}`);
          error.status = 400;
          error.availableBudget = available;
          throw error;
        }

        await repository.updateBudgetCommittedAmount(client, budgetId, tenantId, numericAmount);

        if (budgetCategory) {
          await repository.updateBudgetAllocationCommittedAmount(client, budgetId, budgetCategory, tenantId, numericAmount);
        }

        const newCommitted = committed + numericAmount;
        const pctUsed = (newCommitted + spent) / total;
        if (pctUsed >= 0.8) {
          const pctInt = Math.round(pctUsed * 100);
          await repository.dispatchBudgetAlertNotification(client, {
            tenantId,
            pctInt,
            budgetName: bRow.name,
            amount: numericAmount
          });
        }
      }

      const targetVendorId = await repository.findTargetVendorId(client, vendorId, tenantId);
      const poNumber = 'PO-2026-' + Math.floor(10000 + Math.random() * 90000);

      const po = await repository.insertPurchaseOrder(client, {
        tenantId,
        vendorId: targetVendorId,
        branchId,
        poNumber,
        itemsDesc,
        numericAmount,
        requestedBy: userId,
        expectedDeliveryDate,
        budgetId,
        budgetCategory
      });

      await client.query('COMMIT');

      await logAction({
        tenantId,
        userId,
        action: 'PURCHASE_ORDER_CREATE',
        resourceType: 'purchase_orders',
        resourceId: po.id,
        details: { poNumber, amount: numericAmount, budgetId, budgetCategory },
        ipAddress
      });

      return { ...po, vendor: 'Approved Publisher' };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async receiveShipment({
    tenantId, userId, poId, bookId, barcode, shelfId, branchId, receivedQuantity
  }) {
    if (!poId || !bookId) {
      const error = new Error('poId and bookId are required for receiving');
      error.status = 400;
      throw error;
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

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
        qty
      });

      const assignedBarcode = barcode || `BC-2026-${Math.floor(100000 + Math.random() * 900000)}`;
      const copy = await repository.insertBookCopy(client, {
        tenantId,
        bookId,
        branchId: targetBranchId,
        shelfId,
        barcode: assignedBarcode
      });

      await repository.updatePoStatus(client, poId, tenantId, 'fulfilled');

      await client.query('COMMIT');

      return {
        message: 'Goods received and copy created in live inventory',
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

  async listInvoices(tenantId) {
    return repository.listInvoices(tenantId);
  }

  async createInvoice({ tenantId, poId, vendorId, invoiceNumber, totalAmount }) {
    if (!invoiceNumber || !totalAmount) {
      const error = new Error('invoiceNumber and totalAmount are required');
      error.status = 400;
      throw error;
    }

    return repository.createInvoice(tenantId, { poId, vendorId, invoiceNumber, totalAmount });
  }

  async exportCsv(tenantId) {
    const rows = await repository.getPoRecordsForCsv(tenantId);
    let csvContent = 'PO Number,Description,Total Amount,Status,Created At\n';
    rows.forEach(r => {
      csvContent += `"${r.po_number}","${r.items_description}","${r.total_amount}","${r.status}","${r.created_at}"\n`;
    });
    return csvContent;
  }
}

module.exports = new ErpService();
