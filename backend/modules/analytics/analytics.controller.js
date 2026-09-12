const analyticsService = require('./analytics.service');

/**
 * Analytics Controller
 * Single Responsibility: HTTP request handling and JSON response dispatch for analytics endpoints.
 */
class AnalyticsController {
  async getOverview(req, res) {
    const dateRange = req.query.dateRange || '30days';
    const startDate = req.query.startDate || null;
    const branchId = req.branchId || req.query.branchId || null;

    try {
      const data = await analyticsService.getOverview(req.tenantId, branchId, dateRange, startDate);
      res.json(data);
    } catch (err) {
      console.error('Analytics overview error:', err);
      res.status(500).json({ error: 'Internal server error calculating analytics overview' });
    }
  }

  async getCirculationReport(req, res) {
    const branchId = req.branchId || req.query.branchId || null;
    const dateRange = req.query.dateRange || '30days';
    const startDate = req.query.startDate || null;

    try {
      const data = await analyticsService.getCirculationReport(req.tenantId, branchId, dateRange, startDate);
      res.json(data);
    } catch (err) {
      console.error('Circulation report error:', err);
      res.status(500).json({ error: 'Internal server error loading circulation report' });
    }
  }

  async getInventoryReport(req, res) {
    const branchId = req.branchId || req.query.branchId || null;
    try {
      const data = await analyticsService.getInventoryReport(req.tenantId, branchId);
      res.json(data);
    } catch (err) {
      console.error('Inventory report error:', err);
      res.status(500).json({ error: 'Internal server error loading inventory report' });
    }
  }

  async getBooksCatalogReport(req, res) {
    try {
      const data = await analyticsService.getBooksCatalogReport(req.tenantId);
      res.json(data);
    } catch (err) {
      console.error('Books catalog report error:', err);
      res.status(500).json({ error: 'Internal server error loading catalog report' });
    }
  }

  async getMembersReport(req, res) {
    try {
      const data = await analyticsService.getMembersReport(req.tenantId);
      res.json(data);
    } catch (err) {
      console.error('Members report error:', err);
      res.status(500).json({ error: 'Internal server error loading member report' });
    }
  }

  async getStaffReport(req, res) {
    try {
      const data = await analyticsService.getStaffReport(req.tenantId);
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
    try {
      const data = await analyticsService.getKioskReport(req.tenantId);
      res.json(data);
    } catch (err) {
      console.error('Kiosk report error:', err);
      res.status(500).json({ error: 'Internal server error loading kiosk report' });
    }
  }

  async getAuditReport(req, res) {
    try {
      const data = await analyticsService.getAuditReport(req.tenantId);
      res.json(data);
    } catch (err) {
      console.error('Audit report error:', err);
      res.status(500).json({ error: 'Internal server error loading audit report' });
    }
  }

  async getSavedReports(req, res) {
    try {
      const data = await analyticsService.getSavedReports(req.tenantId);
      res.json(data);
    } catch (err) {
      console.error('Saved reports error:', err);
      res.status(500).json({ error: 'Internal server error loading saved reports' });
    }
  }

  async createSavedReport(req, res) {
    const { name, description, dataSource, columns, filters } = req.body;
    if (!name || !dataSource) return res.status(400).json({ error: 'name and dataSource are required' });

    try {
      const report = await analyticsService.createSavedReport(req.tenantId, req.user.userId, {
        name,
        description,
        dataSource,
        columns,
        filters
      });
      res.status(201).json(report);
    } catch (err) {
      console.error('Create saved report error:', err);
      res.status(500).json({ error: 'Internal server error creating saved report' });
    }
  }

  async getScheduledReports(req, res) {
    try {
      const data = await analyticsService.getScheduledReports(req.tenantId);
      res.json(data);
    } catch (err) {
      console.error('Scheduled reports error:', err);
      res.status(500).json({ error: 'Internal server error loading scheduled reports' });
    }
  }

  async createScheduledReport(req, res) {
    const { reportName, dataSource, frequency, recipients, format } = req.body;
    if (!reportName || !recipients) return res.status(400).json({ error: 'reportName and recipients are required' });

    try {
      const report = await analyticsService.createScheduledReport(req.tenantId, req.user.userId, {
        reportName,
        dataSource,
        frequency,
        recipients,
        format
      });
      res.status(201).json(report);
    } catch (err) {
      console.error('Create scheduled report error:', err);
      res.status(500).json({ error: 'Internal server error creating scheduled report' });
    }
  }

  async getPopularBooks(req, res) {
    try {
      const data = await analyticsService.getPopularBooks(req.tenantId);
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  getInsights(req, res) {
    res.json(analyticsService.getAiInsights());
  }

  getPredictions(req, res) {
    res.json(analyticsService.getAiPredictions());
  }

  askAi(req, res) {
    res.json(analyticsService.askAi(req.body.question));
  }

  async exportCsv(req, res) {
    try {
      const csv = await analyticsService.generateExportCsv(req.tenantId);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="library_report.csv"');
      res.send(csv);
    } catch (err) {
      res.status(500).json({ error: 'Failed exporting CSV report' });
    }
  }
}

module.exports = new AnalyticsController();
