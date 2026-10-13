const service = require('./erp.service');

/**
 * ErpController
 * Single Responsibility: HTTP interface for Vendors, Purchase Orders, Budget, and Receiving.
 */
class ErpController {
  async getDashboard(req, res) {
    try {
      const branchId = req.branchId || req.query.branchId || null;
      const data = await service.getDashboard(req.tenantId, branchId);
      res.json(data);
    } catch (err) {
      console.error('ERP Dashboard Error:', err);
      res.status(err.status || 500).json({ error: err.message || 'Failed to load procurement dashboard' });
    }
  }

  // ==========================================
  // VENDORS
  // ==========================================

  async listVendors(req, res) {
    try {
      const { search, status, page, limit } = req.query;
      const data = await service.listVendors(req.tenantId, { search, status, page, limit });
      res.json(data);
    } catch (err) {
      console.error('List Vendors Error:', err);
      res.status(err.status || 500).json({ error: err.message || 'Failed to list vendors' });
    }
  }

  async getVendorById(req, res) {
    try {
      const vendor = await service.getVendorById(req.tenantId, req.params.id);
      res.json(vendor);
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message || 'Failed to get vendor details' });
    }
  }

  async createVendor(req, res) {
    try {
      const vendor = await service.createVendor({
        tenantId: req.tenantId,
        userId: req.user?.userId,
        ipAddress: req.ip,
        ...req.body
      });
      res.status(201).json(vendor);
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message || 'Failed to create vendor' });
    }
  }

  async updateVendor(req, res) {
    try {
      const vendor = await service.updateVendor({
        tenantId: req.tenantId,
        userId: req.user?.userId,
        ipAddress: req.ip,
        id: req.params.id,
        ...req.body
      });
      res.json(vendor);
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message || 'Failed to update vendor' });
    }
  }

  async deleteVendor(req, res) {
    try {
      const result = await service.deleteVendor({
        tenantId: req.tenantId,
        userId: req.user?.userId,
        ipAddress: req.ip,
        id: req.params.id
      });
      res.json(result);
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message || 'Failed to delete vendor' });
    }
  }

  // Backward compatibility alias for publisher directory tests
  async listPublishers(req, res) {
    return this.listVendors(req, res);
  }

  async createPublisher(req, res) {
    return this.createVendor(req, res);
  }

  // ==========================================
  // PURCHASE ORDERS
  // ==========================================

  async listPurchaseOrders(req, res) {
    try {
      const { branchId, search, status, page, limit } = req.query;
      const effectiveBranchId = branchId || req.branchId || null;
      const data = await service.listPurchaseOrders(req.tenantId, {
        branchId: effectiveBranchId,
        search,
        status,
        page,
        limit
      });
      res.json(data);
    } catch (err) {
      console.error('List POs Error:', err);
      res.status(err.status || 500).json({ error: err.message || 'Failed to list purchase orders' });
    }
  }

  async getPurchaseOrderById(req, res) {
    try {
      const po = await service.getPurchaseOrderById(req.tenantId, req.params.id);
      res.json(po);
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message || 'Failed to get purchase order' });
    }
  }

  async createPurchaseOrder(req, res) {
    try {
      const po = await service.createPurchaseOrder({
        tenantId: req.tenantId,
        userId: req.user?.userId,
        ipAddress: req.ip,
        branchId: req.body.branchId || req.branchId || null,
        ...req.body
      });
      res.status(201).json(po);
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message || 'Failed to create purchase order' });
    }
  }

  async updatePoStatus(req, res) {
    try {
      const { status } = req.body;
      const po = await service.updatePoStatus({
        tenantId: req.tenantId,
        userId: req.user?.userId,
        ipAddress: req.ip,
        id: req.params.id,
        status
      });
      res.json(po);
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message || 'Failed to update order status' });
    }
  }

  // ==========================================
  // RECEIVING
  // ==========================================

  async receiveShipment(req, res) {
    try {
      const result = await service.receiveShipment({
        tenantId: req.tenantId,
        userId: req.user?.userId,
        ipAddress: req.ip,
        poId: req.body.poId || req.params.id,
        ...req.body
      });
      res.status(201).json(result);
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message || 'Failed to process receiving' });
    }
  }

  // ==========================================
  // BUDGETS
  // ==========================================

  async getBudgetSummary(req, res) {
    try {
      const branchId = req.branchId || req.query.branchId || null;
      const data = await service.getBudgetSummary(req.tenantId, branchId);
      res.json(data);
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message || 'Failed to load budget summary' });
    }
  }

  // ==========================================
  // CSV EXPORT
  // ==========================================

  async exportCsv(req, res) {
    const branchId = req.branchId || req.query.branchId || null;
    try {
      const csv = await service.exportCsv(req.tenantId, branchId);
      res.header('Content-Type', 'text/csv');
      res.attachment(`procurement_orders_${Date.now()}.csv`);
      res.send(csv);
    } catch (err) {
      res.status(500).json({ error: 'Failed to export CSV' });
    }
  }
}

module.exports = new ErpController();
