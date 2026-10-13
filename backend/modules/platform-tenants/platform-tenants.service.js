const platformTenantsRepository = require('./platform-tenants.repository');
const { logAction } = require('../../utils/audit');

/**
 * Platform Tenants Service
 * Single Responsibility: Business logic for super-admin platform administration, tenant provisioning, tier allocations, and audit logging.
 */
class PlatformTenantsService {
  async listTenants() {
    return platformTenantsRepository.listTenants();
  }

  async getMetrics() {
    return platformTenantsRepository.getPlatformMetrics();
  }

  async listUsers(params) {
    const page = Math.max(parseInt(params.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(params.limit, 10) || 50, 1), 200);
    const offset = (page - 1) * limit;

    return platformTenantsRepository.listUsers({
      search: params.search || '',
      role: params.role || '',
      affiliation: params.affiliation || '',
      tenantId: params.tenantId || '',
      limit,
      offset
    });
  }

  async updateUserStatus(userId, actorId, isActive, ip) {
    const user = await platformTenantsRepository.updateUserStatus(userId, isActive);
    if (!user) {
      return { error: 'User not found', status: 404 };
    }

    await logAction({
      tenantId: null,
      userId: actorId,
      action: isActive ? 'PLATFORM_USER_ACTIVATE' : 'PLATFORM_USER_DEACTIVATE',
      resourceType: 'users',
      resourceId: userId,
      details: {},
      ipAddress: ip
    });

    return { user };
  }

  async createTenant(actorId, data, ip) {
    const { orgName, subdomain, adminName, adminEmail, adminPhone, phone, phoneNumber, password, tier } = data;

    if (!orgName || !subdomain || !adminName || !adminEmail || !password || !tier) {
      return { error: 'orgName, subdomain, adminName, adminEmail, password, and tier are required', status: 400 };
    }
    if (!['basic', 'standard', 'premium'].includes(tier)) {
      return { error: 'tier must be one of basic, standard, premium', status: 400 };
    }

    const cleanPhone = (adminPhone || phone || phoneNumber || '').trim() || null;
    const maxBranches = tier === 'basic' ? 1 : tier === 'standard' ? 5 : 999;
    const cleanSubdomain = subdomain.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!cleanSubdomain || cleanSubdomain.length < 3) {
      return { error: 'Subdomain must be at least 3 characters (letters/numbers only)', status: 400 };
    }

    try {
      const result = await platformTenantsRepository.createTenantTx({
        orgName,
        cleanSubdomain,
        tier,
        maxBranches,
        adminName,
        adminEmail,
        cleanPhone,
        password
      });

      await logAction({
        tenantId: null,
        userId: actorId,
        action: 'PLATFORM_TENANT_CREATE',
        resourceType: 'tenants',
        resourceId: result.tenant.id,
        details: { name: orgName, tier, createdBy: 'super_admin' },
        ipAddress: ip
      });

      return { result, status: 201 };
    } catch (err) {
      if (err.code === '23505') {
        return { error: 'A tenant with this subdomain or an admin user with this email already exists', status: 409 };
      }
      throw err;
    }
  }

  async updatePlan(tenantId, actorId, tier, ip) {
    if (!['basic', 'standard', 'premium'].includes(tier)) {
      return { error: 'Invalid tier. Must be basic, standard, or premium.', status: 400 };
    }
    const maxBranches = tier === 'basic' ? 1 : tier === 'standard' ? 5 : 999;

    const updated = await platformTenantsRepository.updateTenantPlan(tenantId, tier, maxBranches);
    if (!updated) {
      return { error: 'Tenant not found', status: 404 };
    }

    await logAction({
      tenantId: null,
      userId: actorId,
      action: 'PLATFORM_TENANT_PLAN_CHANGE',
      resourceType: 'tenants',
      resourceId: tenantId,
      details: { tier },
      ipAddress: ip
    });

    return { data: updated };
  }

  async suspendTenant(tenantId, actorId, ip) {
    const updated = await platformTenantsRepository.suspendTenant(tenantId);
    if (!updated) {
      return { error: 'Tenant not found', status: 404 };
    }

    await logAction({
      tenantId: null,
      userId: actorId,
      action: 'PLATFORM_TENANT_SUSPEND',
      resourceType: 'tenants',
      resourceId: tenantId,
      details: {},
      ipAddress: ip
    });

    return { id: tenantId, suspended: true };
  }

  async activateTenant(tenantId, actorId, ip) {
    const updated = await platformTenantsRepository.activateTenant(tenantId);
    if (!updated) {
      return { error: 'Tenant not found', status: 404 };
    }

    await logAction({
      tenantId: null,
      userId: actorId,
      action: 'PLATFORM_TENANT_ACTIVATE',
      resourceType: 'tenants',
      resourceId: tenantId,
      details: {},
      ipAddress: ip
    });

    return { id: tenantId, activated: true };
  }

  async getTenantDetails(tenantId) {
    const details = await platformTenantsRepository.getTenantDetails(tenantId);
    if (!details) {
      return { error: 'Tenant not found', status: 404 };
    }
    return { data: details };
  }

  async deleteTenant(tenantId, actorId, ip) {
    const deleted = await platformTenantsRepository.deleteTenantTx(tenantId);
    if (!deleted) {
      return { error: 'Tenant not found', status: 404 };
    }

    await logAction({
      tenantId: null,
      userId: actorId,
      action: 'PLATFORM_TENANT_DELETE',
      resourceType: 'tenants',
      resourceId: tenantId,
      details: { name: deleted.name, subdomain: deleted.subdomain },
      ipAddress: ip
    });

    return { message: `Tenant "${deleted.name}" and all associated assets were permanently deleted.`, tenant: deleted };
  }

  async resetAdminPassword(tenantId, actorId, { newPassword, userId }, ip) {
    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      return { error: 'Password must be at least 6 characters.', status: 400 };
    }

    const updatedUser = await platformTenantsRepository.resetAdminPassword(tenantId, newPassword, userId);
    if (!updatedUser) {
      return { error: 'User or tenant not found.', status: 404 };
    }

    await logAction({
      tenantId: null,
      userId: actorId,
      action: 'PLATFORM_TENANT_ADMIN_PASSWORD_RESET',
      resourceType: 'users',
      resourceId: updatedUser.id,
      details: { email: updatedUser.email, role: updatedUser.role },
      ipAddress: ip
    });

    return { message: `Password for ${updatedUser.fullName} (${updatedUser.email}) updated successfully.`, user: updatedUser };
  }

  async getSubscriptionPlans() {
    return platformTenantsRepository.getSubscriptionPlans();
  }

  async updateSubscriptionPlan(tier, actorId, data, ip) {
    const targetTier = tier ? tier.toLowerCase() : '';
    if (!['basic', 'standard', 'premium'].includes(targetTier)) {
      return { error: 'Invalid plan tier specified.', status: 400 };
    }

    const { name, description, price, billingPeriod, maxBranches, isActive, featureFlags } = data;

    if (!name || typeof name !== 'string' || name.trim() === '') {
      return { error: 'Plan name cannot be empty.', status: 400 };
    }

    const numericPrice = parseFloat(price);
    if (isNaN(numericPrice) || numericPrice < 0) {
      return { error: 'Price must be a valid non-negative number.', status: 400 };
    }

    const numericMaxBranches = parseInt(maxBranches, 10);
    if (isNaN(numericMaxBranches) || numericMaxBranches < 1) {
      return { error: 'Max branches limit must be at least 1.', status: 400 };
    }

    const updated = await platformTenantsRepository.updateSubscriptionPlan(targetTier, {
      name,
      description,
      numericPrice,
      billingPeriod,
      numericMaxBranches,
      isActive,
      featureFlags
    });

    if (!updated) {
      return { error: 'Subscription plan tier not found.', status: 404 };
    }

    await logAction({
      tenantId: null,
      userId: actorId,
      action: 'PLATFORM_PLAN_UPDATE',
      resourceType: 'subscription_plans',
      resourceId: targetTier,
      details: { name, price: numericPrice, maxBranches: numericMaxBranches },
      ipAddress: ip
    });

    return { data: updated };
  }

  async checkHealth() {
    return platformTenantsRepository.checkHealth();
  }
}

module.exports = new PlatformTenantsService();
