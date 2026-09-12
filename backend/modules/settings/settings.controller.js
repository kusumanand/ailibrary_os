const { z } = require('zod');
const settingsService = require('./settings.service');
const integrationsService = require('./integrations.service');

const customIntegrationCreateSchema = z.object({
  name: z.string().min(1, 'Integration name is required').max(150),
  type: z.enum(['whatsapp', 'sms', 'email', 'payment', 'ai', 'webhook']),
  provider: z.string().min(1, 'Provider is required').max(50),
  endpointUrl: z.string().url('Invalid endpoint URL').optional().nullable().or(z.literal('')),
  config: z.record(z.any()).optional().default({}),
  credentials: z.record(z.any()).optional().default({}),
  isEnabled: z.boolean().optional().default(true)
});

const customIntegrationUpdateSchema = z.object({
  name: z.string().min(1).max(150).optional(),
  provider: z.string().min(1).max(50).optional(),
  endpointUrl: z.string().url().optional().nullable().or(z.literal('')),
  config: z.record(z.any()).optional(),
  credentials: z.record(z.any()).optional(),
  isEnabled: z.boolean().optional()
});

const settingsUpdateSchema = z.object({
  // General Profile
  libraryName: z.string().min(1).max(255).optional(),
  code: z.string().max(50).optional().nullable(),
  description: z.string().max(2000).optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal('')),
  phone: z.string().max(50).optional().nullable(),
  website: z.string().max(255).optional().nullable().or(z.literal('')),
  address: z.string().max(2000).optional().nullable(),
  city: z.string().max(100).optional().nullable(),
  state: z.string().max(100).optional().nullable(),
  country: z.string().max(100).optional().nullable(),
  timezone: z.string().max(100).optional(),
  currency: z.string().max(20).optional(),
  dateFormat: z.string().max(50).optional(),
  timeFormat: z.string().max(50).optional(),
  openingTime: z.string().optional(),
  closingTime: z.string().optional(),

  // Circulation & Fines
  fineGracePeriodDays: z.coerce.number().int().min(0).max(30).optional(),
  maxRenewals: z.coerce.number().int().min(0).max(10).optional(),
  maxBooksPerMember: z.coerce.number().int().min(1).max(50).optional(),
  defaultLoanPeriodDays: z.coerce.number().int().min(1).max(90).optional(),
  maxReservationsPerMember: z.coerce.number().int().min(0).max(20).optional(),

  // Catalog & Barcode
  barcodePrefix: z.string().max(50).optional(),
  autoGenerateBarcode: z.boolean().optional(),

  // Member Rules
  memberSelfRegistrationEnabled: z.boolean().optional(),
  memberAutoApprovalEnabled: z.boolean().optional(),
  memberIdPrefix: z.string().max(50).optional(),

  // Notification Gateways
  emailNotificationsEnabled: z.boolean().optional(),
  smsNotificationsEnabled: z.boolean().optional(),
  whatsappNotificationsEnabled: z.boolean().optional(),

  // AI Intelligence
  aiEnabled: z.boolean().optional(),
  aiAutoCatalog: z.boolean().optional(),
  aiOverdueRiskScoring: z.boolean().optional(),
  aiRecommendations: z.boolean().optional(),
  aiSemanticSearch: z.boolean().optional(),
  aiInsightCadence: z.enum(['realtime', 'daily', 'weekly']).optional(),

  // DRM & Security Policies
  drmEnabled: z.boolean().optional(),
  maxConcurrentSessions: z.coerce.number().int().min(1).max(20).optional(),
  heartbeatTimeoutMinutes: z.coerce.number().int().min(1).max(120).optional(),
  maxDigitalBorrowDays: z.coerce.number().int().min(1).max(365).optional(),
  watermarkEnabled: z.boolean().optional(),
  restrictClipboard: z.boolean().optional(),
  offlineLeaseEnabled: z.boolean().optional(),

  // ERP & Procurement
  fiscalYearStart: z.string().max(50).optional(),
  poApprovalThreshold: z.coerce.number().min(0).max(100000000).optional(),
  defaultTaxRate: z.coerce.number().min(0).max(100).optional(),
  strictBudgetLock: z.boolean().optional(),
  autoEncumberFunds: z.boolean().optional(),
  defaultPaymentTerms: z.string().max(50).optional(),

  // Appearance & Branding
  primaryColor: z.string().max(50).optional(),
  logoUrl: z.string().max(2000).optional().nullable().or(z.literal('')),
  uiDensity: z.enum(['compact', 'comfortable', 'spacious']).optional()
}).passthrough();

const securitySettingsSchema = z.object({
  maxFailedLogins: z.coerce.number().int().min(1).max(20).optional(),
  accountLockMinutes: z.coerce.number().int().min(1).max(1440).optional(),
  sessionTimeoutMinutes: z.coerce.number().int().min(5).max(1440).optional(),
  auditRetentionDays: z.coerce.number().int().min(30).max(3650).optional()
});

const holidaySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD'),
  name: z.string().min(1).max(200)
});

const planSchema = z.object({
  name: z.string().min(1).max(100),
  maxBooksAllowed: z.coerce.number().int().min(1).max(100),
  maxBorrowDays: z.coerce.number().int().min(1).max(365),
  finePerDay: z.coerce.number().min(0).max(1000),
  monthlyFee: z.coerce.number().min(0).max(100000)
});

/**
 * Settings Controller
 * Single Responsibility: HTTP validation, extraction, and responses for tenant settings.
 */
class SettingsController {
  async getDashboard(req, res) {
    try {
      const data = await settingsService.getDashboard(req.tenantId);
      res.json(data);
    } catch (err) {
      console.error('Settings dashboard error:', err);
      res.status(500).json({ error: 'Internal server error calculating settings dashboard' });
    }
  }

  async getSettings(req, res) {
    try {
      const settings = await settingsService.getSettings(req.tenantId);
      res.json(settings);
    } catch (err) {
      console.error('Get settings error:', err);
      res.status(500).json({ error: 'Internal server error fetching settings' });
    }
  }

  async updateSettings(req, res) {
    const parsed = settingsUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten().fieldErrors });
    }

    try {
      const updated = await settingsService.updateSettings(req.tenantId, req.user?.userId || req.user?.id, parsed.data, req.ip);
      res.json(updated);
    } catch (err) {
      console.error('Update settings error:', err);
      res.status(500).json({ error: 'Internal server error updating settings' });
    }
  }

  async getSecuritySettings(req, res) {
    try {
      const security = await settingsService.getSecuritySettings(req.tenantId);
      res.json(security);
    } catch (err) {
      console.error('Get security settings error:', err);
      res.status(500).json({ error: 'Failed fetching security settings' });
    }
  }

  async updateSecuritySettings(req, res) {
    const parsed = securitySettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid security settings input', details: parsed.error.flatten().fieldErrors });
    }

    try {
      const updated = await settingsService.updateSecuritySettings(req.tenantId, req.user?.userId || req.user?.id, parsed.data, req.ip);
      res.json(updated);
    } catch (err) {
      console.error('Update security settings error:', err);
      res.status(500).json({ error: 'Failed updating security settings' });
    }
  }

  async getIntegrations(req, res) {
    try {
      const integrations = await settingsService.getIntegrations(req.tenantId);
      res.json(integrations);
    } catch (err) {
      res.status(500).json({ error: 'Failed fetching integration status' });
    }
  }

  async addHoliday(req, res) {
    const body = { date: req.body?.date, name: req.body?.name || req.body?.description };
    const parsed = holidaySchema.safeParse(body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten().fieldErrors });
    }

    try {
      const result = await settingsService.addHoliday(req.tenantId, parsed.data);
      res.status(201).json(result);
    } catch (err) {
      res.status(500).json({ error: 'Internal server error adding holiday' });
    }
  }

  async removeHoliday(req, res) {
    try {
      const result = await settingsService.removeHoliday(req.tenantId, req.params.date);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: 'Internal server error removing holiday' });
    }
  }

  async listMembershipPlans(req, res) {
    try {
      const plans = await settingsService.listMembershipPlans(req.tenantId);
      res.json(plans);
    } catch (err) {
      console.error('List membership plans error:', err);
      res.status(500).json({ error: 'Internal server error listing membership plans' });
    }
  }

  async createMembershipPlan(req, res) {
    const parsed = planSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten().fieldErrors });
    }

    try {
      const plan = await settingsService.createMembershipPlan(
        req.tenantId,
        req.user?.userId || req.user?.id || null,
        parsed.data,
        req.ip
      );
      res.status(201).json(plan);
    } catch (err) {
      console.error('Create membership plan error:', err);
      res.status(500).json({ error: 'Internal server error creating membership plan' });
    }
  }

  async updateMembershipPlan(req, res) {
    const parsed = planSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten().fieldErrors });
    }

    try {
      const result = await settingsService.updateMembershipPlan(
        req.tenantId,
        req.user?.userId || req.user?.id || null,
        req.params.id,
        parsed.data,
        req.ip
      );
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.json(result.data);
    } catch (err) {
      console.error('Error updating membership plan:', err);
      res.status(500).json({ error: 'Internal server error updating membership plan' });
    }
  }

  async deleteMembershipPlan(req, res) {
    try {
      const result = await settingsService.deleteMembershipPlan(
        req.tenantId,
        req.user?.userId || req.user?.id || null,
        req.params.id,
        req.ip
      );
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.json(result);
    } catch (err) {
      console.error('Error deleting membership plan:', err);
      res.status(500).json({ error: 'Internal server error deleting membership plan' });
    }
  }

  async exportBackup(req, res) {
    try {
      const backup = await settingsService.exportBackup(req.tenantId);
      res.json(backup);
    } catch (err) {
      res.status(500).json({ error: 'Failed generating backup export' });
    }
  }

  // ================= Custom Tenant Integrations =================
  async getCustomIntegrations(req, res) {
    try {
      const list = await integrationsService.list(req.tenantId);
      res.json(list);
    } catch (err) {
      console.error('Error fetching custom integrations:', err);
      res.status(500).json({ error: 'Failed fetching custom integrations' });
    }
  }

  async getCustomIntegrationById(req, res) {
    try {
      const result = await integrationsService.getById(req.tenantId, req.params.id);
      if (result.error) {
        return res.status(result.status || 404).json({ error: result.error });
      }
      res.json(result.data);
    } catch (err) {
      console.error('Error fetching integration:', err);
      res.status(500).json({ error: 'Failed fetching integration details' });
    }
  }

  async createCustomIntegration(req, res) {
    const parsed = customIntegrationCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid integration parameters', details: parsed.error.flatten().fieldErrors });
    }

    try {
      const result = await integrationsService.create(
        req.tenantId,
        req.user?.userId || req.user?.id || null,
        parsed.data,
        req.ip
      );
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.status(201).json(result.data);
    } catch (err) {
      console.error('Error creating custom integration:', err);
      res.status(400).json({ error: err.message || 'Failed creating custom integration' });
    }
  }

  async updateCustomIntegration(req, res) {
    const parsed = customIntegrationUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid integration parameters', details: parsed.error.flatten().fieldErrors });
    }

    try {
      const result = await integrationsService.update(
        req.tenantId,
        req.user?.userId || req.user?.id || null,
        req.params.id,
        parsed.data,
        req.ip
      );
      if (result.error) {
        return res.status(result.status || 404).json({ error: result.error });
      }
      res.json(result.data);
    } catch (err) {
      console.error('Error updating custom integration:', err);
      res.status(400).json({ error: err.message || 'Failed updating custom integration' });
    }
  }

  async toggleCustomIntegration(req, res) {
    const { isEnabled } = req.body;
    if (typeof isEnabled !== 'boolean') {
      return res.status(400).json({ error: 'isEnabled must be a boolean' });
    }

    try {
      const result = await integrationsService.toggle(
        req.tenantId,
        req.user?.userId || req.user?.id || null,
        req.params.id,
        isEnabled,
        req.ip
      );
      if (result.error) {
        return res.status(result.status || 404).json({ error: result.error });
      }
      res.json(result.data);
    } catch (err) {
      console.error('Error toggling custom integration:', err);
      res.status(500).json({ error: 'Failed toggling custom integration' });
    }
  }

  async deleteCustomIntegration(req, res) {
    try {
      const result = await integrationsService.delete(
        req.tenantId,
        req.user?.userId || req.user?.id || null,
        req.params.id,
        req.ip
      );
      if (result.error) {
        return res.status(result.status || 404).json({ error: result.error });
      }
      res.json(result);
    } catch (err) {
      console.error('Error deleting custom integration:', err);
      res.status(500).json({ error: 'Failed deleting custom integration' });
    }
  }

  async testCustomIntegration(req, res) {
    try {
      const result = await integrationsService.testConnection(
        req.tenantId,
        req.user?.userId || req.user?.id || null,
        req.params.id,
        req.ip
      );
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.json(result.data);
    } catch (err) {
      console.error('Error testing custom integration:', err);
      res.status(500).json({ error: err.message || 'Failed testing connection' });
    }
  }
}

module.exports = new SettingsController();
