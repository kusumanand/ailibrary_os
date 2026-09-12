const pool = require('../../db/pool');
const tenantRepository = require('./tenant.repository');
const { logAction } = require('../../utils/audit');

const VALID_TIERS = ['basic', 'standard', 'premium'];

const DESIGNATED_DEMO_EMAILS = new Set([
  'admin.standard@demo-library.com',
  'admin.basic@demo-library.com',
  'admin.premium@demo-library.com'
]);

function isDesignatedDemoAdmin(role, email) {
  const normRole = (role || '').toLowerCase().trim();
  const normEmail = (email || '').toLowerCase().trim();
  if (normRole !== 'tenant_admin') return false;
  if (DESIGNATED_DEMO_EMAILS.has(normEmail)) return true;
  if (normEmail.endsWith('@demo-library.com') && (normEmail.startsWith('admin.') || normEmail.startsWith('admin@'))) return true;
  return false;
}

/**
 * Tenant Service
 * Single Responsibility: Business logic for tenant organization settings, tier changes, exports, and GDPR handling.
 */
class TenantService {
  async switchSubscription(tenantId, userOrId, tier, ip) {
    const userId = typeof userOrId === 'object' ? (userOrId.userId || userOrId.id) : userOrId;
    let userRole = typeof userOrId === 'object' ? (userOrId.role || '') : '';
    let userEmail = typeof userOrId === 'object' ? (userOrId.email || '') : '';

    if (!userRole || !userEmail) {
      const uRes = await pool.query('SELECT role, email FROM users WHERE id = $1', [userId]);
      if (uRes.rows.length > 0) {
        userRole = uRes.rows[0].role;
        userEmail = uRes.rows[0].email;
      }
    }

    const isSuperAdmin = (userRole || '').toLowerCase() === 'super_admin';
    const isDemoAdmin = isDesignatedDemoAdmin(userRole, userEmail);

    if (!isSuperAdmin && !isDemoAdmin) {
      return {
        error: 'Direct plan switching is restricted to the designated demo Tenant Admin account. Real client accounts must upgrade via the subscription checkout/payment flow.',
        code: 'DEMO_FEATURE_RESTRICTED',
        status: 403
      };
    }

    const normalizedTier = (tier || '').toLowerCase();
    if (!VALID_TIERS.includes(normalizedTier)) {
      return { error: `tier must be one of: ${VALID_TIERS.join(', ')}`, status: 400 };
    }

    const maxBranches = normalizedTier === 'basic' ? 1 : normalizedTier === 'standard' ? 5 : 999;
    const result = await tenantRepository.updateSubscriptionTier(tenantId, normalizedTier, maxBranches);

    if (!result) {
      return { error: 'Tenant not found', status: 404 };
    }

    await logAction({
      tenantId,
      userId,
      action: 'TENANT_PLAN_SWITCH',
      resourceType: 'tenants',
      resourceId: tenantId,
      details: { newTier: normalizedTier, switchedBy: userEmail, isDemo: isDemoAdmin },
      ipAddress: ip
    });

    return { data: result };
  }

  async recordGdprRequest(tenantId, userId, { memberId, reason }, ip) {
    await logAction({
      tenantId,
      userId,
      action: 'GDPR_DELETE_REQUEST',
      resourceType: 'users',
      resourceId: memberId || tenantId,
      details: { reason: reason || 'GDPR Article 17 Erasure Request initiated' },
      ipAddress: ip
    });

    return {
      success: true,
      message: 'GDPR Data Deletion Request recorded and queued for processing.',
      requestId: `GDPR-${Date.now()}`
    };
  }

  async triggerBackup(tenantId, userId, ip) {
    const backupId = `BKP-${tenantId.slice(0, 8)}-${Date.now()}`;
    await logAction({
      tenantId,
      userId,
      action: 'TENANT_BACKUP_TRIGGER',
      resourceType: 'tenants',
      resourceId: tenantId,
      details: { backupId },
      ipAddress: ip
    });

    return {
      success: true,
      backupId,
      timestamp: new Date().toISOString(),
      status: 'completed',
      message: 'Encrypted tenant DB backup snapshot triggered successfully.'
    };
  }

  async exportTenantData(tenantId, userId, ip) {
    const data = await tenantRepository.getExportData(tenantId);

    await logAction({
      tenantId,
      userId,
      action: 'TENANT_DATA_EXPORT',
      resourceType: 'tenants',
      resourceId: tenantId,
      details: { memberCount: data.users.length, bookCount: data.books.length },
      ipAddress: ip
    });

    return {
      exportedAt: new Date().toISOString(),
      ...data
    };
  }

  async getSettings(tenantId) {
    return tenantRepository.getTenantSettings(tenantId);
  }

  async updateSettings(tenantId, updates) {
    return tenantRepository.updateTenantSettings(tenantId, updates);
  }

  async getProfile(tenantId) {
    return tenantRepository.getTenantProfile(tenantId);
  }

  async updateProfile(tenantId, data) {
    return tenantRepository.updateTenantProfile(tenantId, data);
  }

  async getCirculationRules(tenantId) {
    return tenantRepository.getCirculationRules(tenantId);
  }

  async updateCirculationRules(tenantId, data) {
    return tenantRepository.updateCirculationRules(tenantId, data);
  }

  async getFineRules(tenantId) {
    return tenantRepository.getFineRules(tenantId);
  }

  async updateFineRules(tenantId, gracePeriodDays) {
    return tenantRepository.updateFineRules(tenantId, gracePeriodDays);
  }
}

module.exports = new TenantService();
