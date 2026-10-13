const platformTenantsService = require('./platform-tenants.service');

/**
 * Platform Tenants Controller
 * Single Responsibility: HTTP extraction and responses for platform administration endpoints.
 */
class PlatformTenantsController {
  async listTenants(req, res) {
    try {
      const tenants = await platformTenantsService.listTenants();
      res.json(tenants);
    } catch (err) {
      console.error('List tenants error:', err);
      res.status(500).json({ error: 'Internal server error while listing tenants' });
    }
  }

  async getMetrics(req, res) {
    try {
      const metrics = await platformTenantsService.getMetrics();
      res.json(metrics);
    } catch (err) {
      console.error('Get platform metrics error:', err);
      res.status(500).json({ error: 'Internal server error while fetching platform metrics' });
    }
  }

  async listUsers(req, res) {
    try {
      const users = await platformTenantsService.listUsers(req.query);
      res.json(users);
    } catch (err) {
      console.error('List platform users error:', err);
      res.status(500).json({ error: 'Internal server error while listing platform users' });
    }
  }

  async updateUserStatus(req, res) {
    const { isActive } = req.body;
    try {
      const result = await platformTenantsService.updateUserStatus(req.params.id, req.user.userId, isActive, req.ip);
      if (result.error) {
        return res.status(result.status || 404).json({ error: result.error });
      }
      res.json(result.user);
    } catch (err) {
      console.error('Update user status error:', err);
      res.status(500).json({ error: 'Internal server error while updating user status' });
    }
  }

  async createTenant(req, res) {
    try {
      const result = await platformTenantsService.createTenant(req.user.userId, req.body, req.ip);
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.status(201).json(result.result);
    } catch (err) {
      console.error('Platform create tenant error:', err);
      res.status(500).json({ error: 'Internal server error while creating tenant' });
    }
  }

  async updatePlan(req, res) {
    const { tier } = req.body;
    try {
      const result = await platformTenantsService.updatePlan(req.params.id, req.user.userId, tier, req.ip);
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.json(result.data);
    } catch (err) {
      console.error('Update tenant plan error:', err);
      res.status(500).json({ error: 'Internal server error while updating tenant plan' });
    }
  }

  async suspendTenant(req, res) {
    try {
      const result = await platformTenantsService.suspendTenant(req.params.id, req.user.userId, req.ip);
      if (result.error) {
        return res.status(result.status || 404).json({ error: result.error });
      }
      res.json(result);
    } catch (err) {
      console.error('Suspend tenant error:', err);
      res.status(500).json({ error: 'Internal server error while suspending tenant' });
    }
  }

  async activateTenant(req, res) {
    try {
      const result = await platformTenantsService.activateTenant(req.params.id, req.user.userId, req.ip);
      if (result.error) {
        return res.status(result.status || 404).json({ error: result.error });
      }
      res.json(result);
    } catch (err) {
      console.error('Activate tenant error:', err);
      res.status(500).json({ error: 'Internal server error while activating tenant' });
    }
  }

  async getTenantDetails(req, res) {
    try {
      const result = await platformTenantsService.getTenantDetails(req.params.id);
      if (result.error) {
        return res.status(result.status || 404).json({ error: result.error });
      }
      res.json(result.data);
    } catch (err) {
      console.error('Get tenant details error:', err);
      res.status(500).json({ error: 'Internal server error while fetching tenant details' });
    }
  }

  async deleteTenant(req, res) {
    try {
      const result = await platformTenantsService.deleteTenant(req.params.id, req.user.userId, req.ip);
      if (result.error) {
        return res.status(result.status || 404).json({ error: result.error });
      }
      res.json(result);
    } catch (err) {
      console.error('Delete tenant error:', err);
      res.status(500).json({ error: 'Internal server error while deleting tenant' });
    }
  }

  async resetAdminPassword(req, res) {
    const { newPassword, userId } = req.body;
    try {
      const result = await platformTenantsService.resetAdminPassword(req.params.id, req.user.userId, { newPassword, userId }, req.ip);
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.json(result);
    } catch (err) {
      console.error('Reset tenant admin password error:', err);
      res.status(500).json({ error: 'Internal server error while resetting admin password' });
    }
  }

  async getSubscriptionPlans(req, res) {
    try {
      const plans = await platformTenantsService.getSubscriptionPlans();
      res.json(plans);
    } catch (err) {
      console.error('List subscription plans error:', err);
      res.status(500).json({ error: 'Could not load subscription plans. Please try again.' });
    }
  }

  async updateSubscriptionPlan(req, res) {
    try {
      const result = await platformTenantsService.updateSubscriptionPlan(req.params.tier, req.user.userId, req.body, req.ip);
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.json(result.data);
    } catch (err) {
      console.error('Update subscription plan error:', err);
      res.status(500).json({ error: 'Could not update the plan. Please try again.' });
    }
  }

  async getHealth(req, res) {
    try {
      const health = await platformTenantsService.checkHealth();
      res.json(health);
    } catch (err) {
      res.status(500).json({ status: 'degraded', error: err.message });
    }
  }
}

module.exports = new PlatformTenantsController();
