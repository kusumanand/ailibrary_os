const membershipPlansService = require('./membership-plans.service');

/**
 * Membership Plans Controller
 * Single Responsibility: HTTP extraction and responses for membership plans endpoints.
 */
class MembershipPlansController {
  async listPlans(req, res) {
    try {
      const plans = await membershipPlansService.listPlans(req.tenantId);
      res.json(plans);
    } catch (err) {
      console.error('List membership plans error:', err);
      res.status(500).json({ error: 'Internal server error fetching membership plans' });
    }
  }

  async getPlan(req, res) {
    try {
      const plan = await membershipPlansService.getPlan(req.params.id, req.tenantId);
      if (!plan) {
        return res.status(404).json({ error: 'Membership plan not found' });
      }
      res.json(plan);
    } catch (err) {
      console.error('Get membership plan error:', err);
      res.status(500).json({ error: 'Internal server error fetching plan details' });
    }
  }

  async createPlan(req, res) {
    try {
      const result = await membershipPlansService.createPlan(req.tenantId, req.user.userId, req.body, req.ip);
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.status(201).json(result.data);
    } catch (err) {
      console.error('Create membership plan error:', err);
      res.status(500).json({ error: 'Internal server error creating membership plan' });
    }
  }

  async updatePlan(req, res) {
    try {
      const result = await membershipPlansService.updatePlan(req.params.id, req.tenantId, req.user.userId, req.body, req.ip);
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.json(result.data);
    } catch (err) {
      console.error('Update membership plan error:', err);
      res.status(500).json({ error: 'Internal server error updating membership plan' });
    }
  }

  async deletePlan(req, res) {
    try {
      const result = await membershipPlansService.deletePlan(req.params.id, req.tenantId, req.user.userId, req.ip);
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.json(result);
    } catch (err) {
      console.error('Delete membership plan error:', err);
      res.status(500).json({ error: 'Internal server error deleting membership plan' });
    }
  }
}

module.exports = new MembershipPlansController();
