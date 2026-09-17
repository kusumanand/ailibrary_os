const erpService = require('./erp.service');

/**
 * ErpController
 * Single Responsibility: HTTP request extraction, validation handling, and response delivery for ERP module.
 */
class ErpController {
  async getDashboard(req, res) {
    try {
      const branchId = req.query.branchId || req.branchId || null;
      const data = await erpService.getDashboard(req.tenantId, branchId);
      res.json(data);
    } catch (err) {
      console.error('ERP dashboard error:', err);
      const status = err.status || 500;
      res.status(status).json({ error: err.message || 'Internal server error calculating ERP metrics' });
    }
  }

  async listPublishers(req, res) {
    try {
      const search = (req.query.search || req.query.q || '').trim();
      const page = req.query.page ? parseInt(req.query.page, 10) : undefined;
      const limit = req.query.limit ? parseInt(req.query.limit, 10) : undefined;
      const paginate = req.query.paginate === 'true' || Boolean(page || limit);
      const publishers = await erpService.listPublishers(req.tenantId, {
        search,
        page,
        limit,
        paginate
      });
      res.json(publishers);
    } catch (err) {
      console.error('List publishers error:', err);
      const status = err.status || 500;
      res.status(status).json({ error: err.message || 'Internal server error listing publishers' });
    }
  }

  async createPublisher(req, res) {
    try {
      const { name, code, contactPerson, email, phone, website, address, city, country, paymentTerms } = req.body;
      const publisher = await erpService.createPublisher({
        tenantId: req.tenantId,
        userId: req.user.userId,
        ipAddress: req.ip,
        name,
        code,
        contactPerson,
        email,
        phone,
        website,
        address,
        city,
        country,
        paymentTerms
      });
      res.status(201).json(publisher);
    } catch (err) {
      console.error('Create publisher error:', err);
      const status = err.status || 500;
      res.status(status).json({ error: err.message || 'Internal server error creating publisher' });
    }
  }

  async listAcquisitions(req, res) {
    try {
      const branchId = req.query.branchId || req.branchId || null;
      const acquisitions = await erpService.listAcquisitions(req.tenantId, branchId);
      res.json(acquisitions);
    } catch (err) {
      console.error('List acquisition requests error:', err);
      const status = err.status || 500;
      res.status(status).json({ error: err.message || 'Internal server error listing acquisition requests' });
    }
  }

  async createAcquisition(req, res) {
    try {
      const { title, author, isbn, publisher, quantity, estimatedUnitCost, priority, reason, branchId } = req.body;
      const acquisition = await erpService.createAcquisition({
        tenantId: req.tenantId,
        userId: req.user.userId,
        title,
        author,
        isbn,
        publisher,
        quantity,
        estimatedUnitCost,
        priority,
        reason,
        branchId: branchId || req.branchId
      });
      res.status(201).json(acquisition);
    } catch (err) {
      console.error('Create acquisition request error:', err);
      const status = err.status || 500;
      res.status(status).json({ error: err.message || 'Internal server error submitting acquisition request' });
    }
  }

  async approveAcquisition(req, res) {
    try {
      const result = await erpService.approveAcquisition({
        tenantId: req.tenantId,
        userId: req.user.userId,
        ipAddress: req.ip,
        id: req.params.id
      });
      res.json(result);
    } catch (err) {
      console.error('Approve acquisition request error:', err);
      const status = err.status || 500;
      res.status(status).json({ error: err.message || 'Internal server error approving acquisition request' });
    }
  }

  async listPurchaseOrders(req, res) {
    try {
      const branchId = req.query.branchId || req.branchId || null;
      const search = (req.query.search || req.query.q || '').trim();
      const status = (req.query.status || '').trim();
      const page = req.query.page ? parseInt(req.query.page, 10) : undefined;
      const limit = req.query.limit ? parseInt(req.query.limit, 10) : undefined;
      const paginate = req.query.paginate === 'true' || Boolean(page || limit);

      const orders = await erpService.listPurchaseOrders(req.tenantId, {
        branchId,
        search,
        status,
        page,
        limit,
        paginate
      });
      res.json(orders);
    } catch (err) {
      console.error('List purchase orders error:', err);
      const status = err.status || 500;
      res.status(status).json({ error: err.message || 'Internal server error listing purchase orders' });
    }
  }

  async createPurchaseOrder(req, res) {
    try {
      const { vendorId, items, description, amount, totalAmount, branchId, expectedDeliveryDate, budgetId, budgetCategory } = req.body;
      const order = await erpService.createPurchaseOrder({
        tenantId: req.tenantId,
        userId: req.user.userId,
        ipAddress: req.ip,
        vendorId,
        items,
        description,
        amount,
        totalAmount,
        branchId: branchId || req.branchId || null,
        expectedDeliveryDate,
        budgetId,
        budgetCategory
      });
      res.status(201).json(order);
    } catch (err) {
      console.error('Create purchase order error:', err);
      const status = err.status || 500;
      res.status(status).json({
        error: err.message || 'Internal server error creating purchase order',
        availableBudget: err.availableBudget
      });
    }
  }

  async receiveShipment(req, res) {
    try {
      const { poId, bookId, barcode, shelfId, branchId, receivedQuantity } = req.body;
      const result = await erpService.receiveShipment({
        tenantId: req.tenantId,
        userId: req.user.userId,
        poId,
        bookId,
        barcode,
        shelfId,
        branchId,
        receivedQuantity
      });
      res.status(201).json(result);
    } catch (err) {
      console.error('Goods receiving error:', err);
      const status = err.status || 500;
      res.status(status).json({ error: err.message || 'Internal server error processing goods receiving' });
    }
  }

  async listInvoices(req, res) {
    try {
      const invoices = await erpService.listInvoices(req.tenantId);
      res.json(invoices);
    } catch (err) {
      console.error('List invoices error:', err);
      const status = err.status || 500;
      res.status(status).json({ error: err.message || 'Internal server error listing invoices' });
    }
  }

  async createInvoice(req, res) {
    try {
      const { poId, vendorId, invoiceNumber, totalAmount } = req.body;
      const invoice = await erpService.createInvoice({
        tenantId: req.tenantId,
        poId,
        vendorId,
        invoiceNumber,
        totalAmount
      });
      res.status(201).json(invoice);
    } catch (err) {
      console.error('Create invoice error:', err);
      const status = err.status || 500;
      res.status(status).json({ error: err.message || 'Internal server error creating invoice' });
    }
  }

  async exportCsv(req, res) {
    try {
      const csvContent = await erpService.exportCsv(req.tenantId);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="procurement_report.csv"');
      res.send(csvContent);
    } catch (err) {
      console.error('Export CSV error:', err);
      res.status(500).json({ error: 'Failed exporting procurement CSV' });
    }
  }
}

module.exports = new ErpController();
