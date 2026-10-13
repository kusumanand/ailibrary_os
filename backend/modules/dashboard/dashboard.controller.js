const { dashboardFor, aiInsights } = require('./dashboard.service');
const { activityRange, page, limit } = require('./dashboard.validators');
const repo = require('./dashboard.repository');

/**
 * Dashboard Controller
 * Single Responsibility: HTTP extraction and responses for role-based dashboard aggregations and telemetry feeds.
 */
class DashboardController {
  async getOverview(req, res) {
    try {
      const role = req.user.role;
      const rawBranch = req.query.branchId || req.branchId;
      const branchId = (rawBranch && rawBranch !== 'all' && rawBranch !== 'undefined') ? rawBranch : null;
      const range = req.query.range || '30d';

      if (role === 'super_admin') return res.json(await dashboardFor(req.user, range, 1, 10));
      if (role === 'member') return res.json(await dashboardFor(req.user, range, 1, 10, req.branchId));
      if (!['tenant_admin', 'librarian', 'assistant_librarian'].includes(role)) {
        return res.status(403).json({ error: 'Dashboard access is not available for this role' });
      }

      const data = await dashboardFor(req.user, activityRange(range), page(req.query.page), limit(req.query.limit), branchId);
      if (data.overview) Object.assign(data, data.overview);
      res.json(data);
    } catch (err) {
      console.error('Dashboard error:', err);
      res.status(500).json({ error: 'Unable to load dashboard information' });
    }
  }

  async getCirculation(req, res) {
    try {
      const branchId = (req.branchId && req.branchId !== 'all') ? req.branchId : (req.query.branchId && req.query.branchId !== 'all' ? req.query.branchId : null);
      const act = await repo.activity(req.tenantId, req.query.days || 30);
      const ov = await repo.tenantOverview(req.tenantId, branchId);
      res.json({ activity: act, overview: ov });
    } catch (err) {
      res.status(500).json({ error: 'Failed to load circulation telemetry' });
    }
  }

  async getMembers(req, res) {
    try {
      const branchId = (req.branchId && req.branchId !== 'all') ? req.branchId : (req.query.branchId && req.query.branchId !== 'all' ? req.query.branchId : null);
      const details = await repo.tenantDetails(req.tenantId, 1, 10, branchId);
      res.json({ members: details.members });
    } catch (err) {
      res.status(500).json({ error: 'Failed to load member analytics' });
    }
  }

  async getInventory(req, res) {
    try {
      const branchId = (req.branchId && req.branchId !== 'all') ? req.branchId : (req.query.branchId && req.query.branchId !== 'all' ? req.query.branchId : null);
      const details = await repo.tenantDetails(req.tenantId, 1, 10, branchId);
      res.json({ inventory: details.inventory, categories: details.categories });
    } catch (err) {
      res.status(500).json({ error: 'Failed to load inventory telemetry' });
    }
  }

  async getBranches(req, res) {
    try {
      const branchId = (req.branchId && req.branchId !== 'all') ? req.branchId : (req.query.branchId && req.query.branchId !== 'all' ? req.query.branchId : null);
      const details = await repo.tenantDetails(req.tenantId, 1, 10, branchId);
      res.json({ branches: details.branches });
    } catch (err) {
      res.status(500).json({ error: 'Failed to load branch telemetry' });
    }
  }

  async getStaff(req, res) {
    try {
      const branchId = (req.branchId && req.branchId !== 'all') ? req.branchId : (req.query.branchId && req.query.branchId !== 'all' ? req.query.branchId : null);
      const details = await repo.tenantDetails(req.tenantId, 1, 10, branchId);
      res.json({ staff: details.staff });
    } catch (err) {
      res.status(500).json({ error: 'Failed to load staff telemetry' });
    }
  }

  async getGuests(req, res) {
    try {
      const branchId = (req.branchId && req.branchId !== 'all') ? req.branchId : (req.query.branchId && req.query.branchId !== 'all' ? req.query.branchId : null);
      const ov = await repo.tenantOverview(req.tenantId, branchId);
      res.json({
        totalGuests: ov.totalGuests,
        newGuestsToday: ov.newGuestsToday,
        todayVisits: ov.todayVisits,
        pendingRequests: ov.pendingGuestRequests,
        openEnquiries: ov.openGuestEnquiries
      });
    } catch (err) {
      res.status(500).json({ error: 'Failed to load guest telemetry' });
    }
  }

  async getFinance(req, res) {
    try {
      const branchId = (req.branchId && req.branchId !== 'all') ? req.branchId : (req.query.branchId && req.query.branchId !== 'all' ? req.query.branchId : null);
      const ov = await repo.tenantOverview(req.tenantId, branchId);
      res.json({
        outstandingFines: ov.outstandingFines,
        collectedFines: ov.collectedFines,
        currentBudget: ov.currentBudget,
        budgetSpent: ov.budgetSpent
      });
    } catch (err) {
      res.status(500).json({ error: 'Failed to load financial telemetry' });
    }
  }

  async getProcurement(req, res) {
    try {
      const branchId = (req.branchId && req.branchId !== 'all') ? req.branchId : (req.query.branchId && req.query.branchId !== 'all' ? req.query.branchId : null);
      const details = await repo.tenantDetails(req.tenantId, 1, 10, branchId);
      res.json({ procurement: details.procurement });
    } catch (err) {
      res.status(500).json({ error: 'Failed to load procurement telemetry' });
    }
  }

  async getAlerts(req, res) {
    try {
      const branchId = (req.branchId && req.branchId !== 'all') ? req.branchId : (req.query.branchId && req.query.branchId !== 'all' ? req.query.branchId : null);
      const details = await repo.tenantDetails(req.tenantId, 1, 10, branchId);
      res.json({ alerts: details.notifications });
    } catch (err) {
      res.status(500).json({ error: 'Failed to load alerts' });
    }
  }

  async getActivity(req, res) {
    try {
      const branchId = (req.branchId && req.branchId !== 'all') ? req.branchId : (req.query.branchId && req.query.branchId !== 'all' ? req.query.branchId : null);
      const details = await repo.tenantDetails(req.tenantId, page(req.query.page), limit(req.query.limit), branchId);
      res.json({ transactions: details.transactions });
    } catch (err) {
      res.status(500).json({ error: 'Failed to load activity stream' });
    }
  }

  async getPopularBooks(req, res) {
    try {
      const branchId = (req.branchId && req.branchId !== 'all') ? req.branchId : (req.query.branchId && req.query.branchId !== 'all' ? req.query.branchId : null);
      const details = await repo.tenantDetails(req.tenantId, 1, 10, branchId);
      res.json({ popular: details.popular });
    } catch (err) {
      res.status(500).json({ error: 'Failed to load popular books' });
    }
  }

  async getAiInsights(req, res) {
    try {
      const branchId = (req.branchId && req.branchId !== 'all') ? req.branchId : (req.query.branchId && req.query.branchId !== 'all' ? req.query.branchId : null);
      const insights = await aiInsights(req.tenantId, branchId);
      res.json(insights);
    } catch (err) {
      res.status(500).json({ error: 'Unable to load AI insights' });
    }
  }
}

module.exports = new DashboardController();
