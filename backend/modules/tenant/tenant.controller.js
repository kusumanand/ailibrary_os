const tenantService = require('./tenant.service');

/**
 * Tenant Controller
 * Single Responsibility: HTTP extraction and response formatting for tenant administrative endpoints.
 */
class TenantController {
  async switchSubscription(req, res) {
    try {
      const result = await tenantService.switchSubscription(req.tenantId, req.user, req.body.tier, req.ip);
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error, code: result.code });
      }
      res.json(result.data);
    } catch (err) {
      console.error('Switch tenant plan error:', err);
      res.status(500).json({ error: 'Internal server error while switching plan' });
    }
  }

  async recordGdprRequest(req, res) {
    try {
      const result = await tenantService.recordGdprRequest(req.tenantId, req.user.userId, req.body, req.ip);
      res.json(result);
    } catch (err) {
      console.error('GDPR delete request error:', err);
      res.status(500).json({ error: 'Internal server error processing GDPR request' });
    }
  }

  async triggerBackup(req, res) {
    try {
      const result = await tenantService.triggerBackup(req.tenantId, req.user.userId, req.ip);
      res.json(result);
    } catch (err) {
      console.error('Tenant backup error:', err);
      res.status(500).json({ error: 'Internal server error initiating backup' });
    }
  }

  async exportData(req, res) {
    try {
      const result = await tenantService.exportTenantData(req.tenantId, req.user.userId, req.ip);
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="tenant-export-${req.tenantId.slice(0, 8)}.json"`);
      res.json(result);
    } catch (err) {
      console.error('Tenant export error:', err);
      res.status(500).json({ error: 'Internal server error exporting tenant data' });
    }
  }

  async getSettings(req, res) {
    try {
      const settings = await tenantService.getSettings(req.tenantId);
      res.json(settings);
    } catch (err) {
      console.error('Get tenant settings error:', err);
      res.status(500).json({ error: 'Internal server error fetching tenant settings' });
    }
  }

  async updateSettings(req, res) {
    try {
      const updated = await tenantService.updateSettings(req.tenantId, req.body);
      res.json(updated);
    } catch (err) {
      console.error('Update tenant settings error:', err);
      res.status(500).json({ error: 'Internal server error updating settings' });
    }
  }

  async getProfile(req, res) {
    try {
      const profile = await tenantService.getProfile(req.tenantId);
      if (!profile) return res.status(404).json({ error: 'Tenant profile not found' });
      res.json(profile);
    } catch (err) {
      console.error('Get tenant profile error:', err);
      res.status(500).json({ error: 'Internal server error fetching tenant profile' });
    }
  }

  async updateProfile(req, res) {
    try {
      const updated = await tenantService.updateProfile(req.tenantId, req.body);
      res.json(updated);
    } catch (err) {
      console.error('Update tenant profile error:', err);
      res.status(500).json({ error: 'Internal server error updating profile' });
    }
  }

  async getCirculationRules(req, res) {
    try {
      const rules = await tenantService.getCirculationRules(req.tenantId);
      res.json(rules);
    } catch (err) {
      console.error('Get circulation rules error:', err);
      res.status(500).json({ error: 'Internal server error fetching circulation rules' });
    }
  }

  async updateCirculationRules(req, res) {
    try {
      const updated = await tenantService.updateCirculationRules(req.tenantId, req.body);
      res.json(updated);
    } catch (err) {
      console.error('Update circulation rules error:', err);
      res.status(500).json({ error: 'Internal server error updating circulation rules' });
    }
  }

  async getFineRules(req, res) {
    try {
      const rules = await tenantService.getFineRules(req.tenantId);
      res.json(rules);
    } catch (err) {
      console.error('Get fine rules error:', err);
      res.status(500).json({ error: 'Internal server error fetching fine rules' });
    }
  }

  async updateFineRules(req, res) {
    try {
      const updated = await tenantService.updateFineRules(req.tenantId, req.body.gracePeriodDays);
      res.json(updated);
    } catch (err) {
      console.error('Update fine rules error:', err);
      res.status(500).json({ error: 'Internal server error updating fine rules' });
    }
  }
}

module.exports = new TenantController();
