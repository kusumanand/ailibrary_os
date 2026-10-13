const analyticsService = require('./analytics.service');

/**
 * Analytics Controller
 * Single Responsibility: HTTP request handling and JSON response dispatch for analytics endpoints.
 */
function extractBranchId(req) {
  const raw = req.branchId || req.query.branchId || req.body?.branchId || null;
  const isUuid = raw && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(raw);
  return (isUuid && raw !== 'all' && raw !== 'undefined') ? raw : null;
}

class AnalyticsController {
  async getOverview(req, res) {
    const dateRange = req.query.dateRange || '30days';
    const startDate = req.query.startDate || null;
    const endDate = req.query.endDate || null;
    const branchId = extractBranchId(req);

    try {
      const data = await analyticsService.getOverview(req.tenantId, branchId, dateRange, startDate, endDate);
      res.json(data);
    } catch (err) {
      console.error('Analytics overview error:', err);
      res.status(500).json({ error: 'Internal server error calculating analytics overview' });
    }
  }

  async getCirculationReport(req, res) {
    const branchId = extractBranchId(req);
    const dateRange = req.query.dateRange || '30days';
    const startDate = req.query.startDate || null;
    const endDate = req.query.endDate || null;

    try {
      const data = await analyticsService.getCirculationReport(req.tenantId, branchId, dateRange, startDate, endDate);
      res.json(data);
    } catch (err) {
      console.error('Circulation report error:', err);
      res.status(500).json({ error: 'Internal server error loading circulation report' });
    }
  }

  async getInventoryReport(req, res) {
    const branchId = extractBranchId(req);
    try {
      const data = await analyticsService.getInventoryReport(req.tenantId, branchId);
      res.json(data);
    } catch (err) {
      console.error('Inventory report error:', err);
      res.status(500).json({ error: 'Internal server error loading inventory report' });
    }
  }

  async getBooksCatalogReport(req, res) {
    const branchId = extractBranchId(req);
    try {
      const data = await analyticsService.getBooksCatalogReport(req.tenantId, branchId);
      res.json(data);
    } catch (err) {
      console.error('Books catalog report error:', err);
      res.status(500).json({ error: 'Internal server error loading catalog report' });
    }
  }

  async getMembersReport(req, res) {
    const branchId = extractBranchId(req);
    try {
      const data = await analyticsService.getMembersReport(req.tenantId, branchId);
      res.json(data);
    } catch (err) {
      console.error('Members report error:', err);
      res.status(500).json({ error: 'Internal server error loading member report' });
    }
  }

  async getStaffReport(req, res) {
    const branchId = extractBranchId(req);
    try {
      const data = await analyticsService.getStaffReport(req.tenantId, branchId);
      res.json(data);
    } catch (err) {
      console.error('Staff report error:', err);
      res.status(500).json({ error: 'Internal server error loading staff report' });
    }
  }

  async getBranchComparisonReport(req, res) {
    try {
      const data = await analyticsService.getBranchComparisonReport(req.tenantId);
      res.json(data);
    } catch (err) {
      console.error('Branch report error:', err);
      res.status(500).json({ error: 'Internal server error loading branch report' });
    }
  }

  async getDigitalReport(req, res) {
    try {
      const data = await analyticsService.getDigitalReport(req.tenantId);
      res.json(data);
    } catch (err) {
      console.error('Digital report error:', err);
      res.status(500).json({ error: 'Internal server error loading digital report' });
    }
  }

  async getKioskReport(req, res) {
    const branchId = extractBranchId(req);
    try {
      const data = await analyticsService.getKioskReport(req.tenantId, branchId);
      res.json(data);
    } catch (err) {
      console.error('Kiosk report error:', err);
      res.status(500).json({ error: 'Internal server error loading kiosk report' });
    }
  }

  async getAuditReport(req, res) {
    const branchId = extractBranchId(req);
    try {
      const data = await analyticsService.getAuditReport(req.tenantId, branchId);
      res.json(data);
    } catch (err) {
      console.error('Audit report error:', err);
      res.status(500).json({ error: 'Internal server error loading audit report' });
    }
  }

  async getPopularBooks(req, res) {
    const branchId = extractBranchId(req);
    try {
      const data = await analyticsService.getPopularBooks(req.tenantId, branchId);
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async getInsights(req, res) {
    const branchId = extractBranchId(req);
    try {
      const data = await analyticsService.getAiInsights(req.tenantId, branchId);
      res.json(data);
    } catch (err) {
      console.error('getInsights error:', err);
      res.status(500).json({ error: 'Failed to generate AI insights' });
    }
  }

  async getPredictions(req, res) {
    const branchId = extractBranchId(req);
    try {
      const data = await analyticsService.getAiPredictions(req.tenantId, branchId);
      res.json(data);
    } catch (err) {
      console.error('getPredictions error:', err);
      res.status(500).json({ error: 'Failed to compute predictions' });
    }
  }

  async askAi(req, res) {
    const branchId = extractBranchId(req);
    try {
      const data = await analyticsService.askAi(req.tenantId, req.body?.question, branchId);
      res.json(data);
    } catch (err) {
      console.error('askAi error:', err);
      res.status(500).json({ error: 'Failed to process AI question' });
    }
  }

  async exportCsv(req, res) {
    const branchId = extractBranchId(req);
    const dateRange = req.query.dateRange || '30days';
    const startDate = req.query.startDate || null;
    const endDate = req.query.endDate || null;
    const reportType = req.query.report || 'circulation';

    try {
      const csv = await analyticsService.generateExportCsv(req.tenantId, {
        reportType,
        branchId,
        dateRange,
        startDate,
        endDate
      });
      const filename = `library_report_${reportType}_${new Date().toISOString().slice(0, 10)}.csv`;
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(csv);
    } catch (err) {
      console.error('Export CSV error:', err);
      res.status(500).json({ error: 'Failed exporting CSV report' });
    }
  }
}

module.exports = new AnalyticsController();
