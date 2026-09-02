const kioskService = require('./kiosk.service');

/**
 * KioskController
 * Single Responsibility: HTTP request extraction, error formatting, and response delivery for kiosk endpoints.
 */
class KioskController {
  async startSession(req, res) {
    try {
      const session = await kioskService.startSession(req);
      res.json(session);
    } catch (err) {
      console.error('Kiosk session start error:', err);
      const status = err.status || 500;
      res.status(status).json({ error: err.message || 'Internal server error starting kiosk session' });
    }
  }

  async identifyMember(req, res) {
    try {
      const { memberQuery, memberId } = req.body;
      const searchKey = (memberQuery || memberId || '').trim();
      const result = await kioskService.identifyMember(searchKey, req);
      res.json(result);
    } catch (err) {
      console.error('Kiosk member identify error:', err);
      const status = err.status || 500;
      res.status(status).json({
        code: err.code,
        error: err.message || 'Internal server error during member identification'
      });
    }
  }

  async scanBarcode(req, res) {
    try {
      const { barcode } = req.body;
      const result = await kioskService.scanBarcode(barcode, req);
      res.json(result);
    } catch (err) {
      console.error('Kiosk barcode scan error:', err);
      const status = err.status || 500;
      res.status(status).json({
        code: err.code,
        error: err.message || 'Internal server error scanning barcode'
      });
    }
  }

  async issueBooks(req, res) {
    try {
      const { memberId, barcodes, borrowDays, staffOverrideBy } = req.body;
      const result = await kioskService.issueBooks({
        memberId,
        barcodes,
        borrowDays,
        staffOverrideBy,
        req
      });
      res.status(201).json(result);
    } catch (err) {
      console.error('Kiosk issue error:', err);
      const status = err.status || 500;
      res.status(status).json({
        code: err.code,
        error: err.message || 'Internal server error processing book issue transaction'
      });
    }
  }

  async returnBooks(req, res) {
    try {
      const { barcodes, condition, staffOverrideBy } = req.body;
      const result = await kioskService.returnBooks({
        barcodes,
        condition,
        staffOverrideBy,
        req
      });
      res.json(result);
    } catch (err) {
      console.error('Kiosk return error:', err);
      const status = err.status || 500;
      res.status(status).json({
        code: err.code,
        error: err.message || 'Internal server error processing book return'
      });
    }
  }

  async renewBook(req, res) {
    try {
      const { barcode, memberId } = req.body;
      const result = await kioskService.renewBook({ barcode, memberId, req });
      res.json(result);
    } catch (err) {
      console.error('Kiosk renew error:', err);
      const status = err.status || 500;
      res.status(status).json({
        code: err.code,
        error: err.message || 'Internal server error processing book renewal'
      });
    }
  }

  async getMemberLoans(req, res) {
    try {
      const memberId = (req.query.memberId || '').trim();
      const loans = await kioskService.getMemberLoans(memberId, req);
      res.json(loans);
    } catch (err) {
      console.error('Kiosk get loans error:', err);
      const status = err.status || 500;
      res.status(status).json({ error: err.message || 'Internal server error fetching member loans' });
    }
  }

  async searchCatalog(req, res) {
    try {
      const search = (req.query.search || req.query.q || '').trim();
      const books = await kioskService.searchCatalog(search, req);
      res.json(books);
    } catch (err) {
      console.error('Kiosk catalog search error:', err);
      const status = err.status || 500;
      res.status(status).json({ error: err.message || 'Internal server error searching kiosk catalog' });
    }
  }

  async staffOverride(req, res) {
    try {
      const { email, password } = req.body;
      const result = await kioskService.staffOverride({ email, password, req });
      res.json(result);
    } catch (err) {
      console.error('Staff override error:', err);
      const status = err.status || 500;
      res.status(status).json({ error: err.message || 'Internal server error authenticating staff override' });
    }
  }
}

module.exports = new KioskController();
