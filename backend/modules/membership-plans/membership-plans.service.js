const membershipPlansRepository = require('./membership-plans.repository');
const { logAction } = require('../../utils/audit');

/**
 * Membership Plans Service
 * Single Responsibility: Business logic, validations, and audit logs for membership plan tiers.
 */
class MembershipPlansService {
  async listPlans(tenantId) {
    return membershipPlansRepository.listPlans(tenantId);
  }

  async getPlan(id, tenantId) {
    return membershipPlansRepository.getPlanById(id, tenantId);
  }

  async createPlan(tenantId, userId, data, ip) {
    if (!data.name) {
      return { error: 'Plan name is required', status: 400 };
    }

    const plan = await membershipPlansRepository.createPlan(tenantId, data);

    await logAction({
      tenantId,
      userId,
      action: 'MEMBERSHIP_PLAN_CREATE',
      resourceType: 'membership_plans',
      resourceId: plan.id,
      details: { name: data.name },
      ipAddress: ip
    });

    return { data: plan, status: 201 };
  }

  async updatePlan(id, tenantId, userId, data, ip) {
    const updated = await membershipPlansRepository.updatePlan(id, tenantId, data);
    if (!updated) {
      return { error: 'Membership plan not found', status: 404 };
    }

    await logAction({
      tenantId,
      userId,
      action: 'MEMBERSHIP_PLAN_UPDATE',
      resourceType: 'membership_plans',
      resourceId: id,
      details: { name: data.name },
      ipAddress: ip
    });

    return { data: updated };
  }

  async deletePlan(id, tenantId, userId, ip) {
    const deleted = await membershipPlansRepository.deletePlan(id, tenantId);
    if (!deleted) {
      return { error: 'Membership plan not found', status: 404 };
    }

    await logAction({
      tenantId,
      userId,
      action: 'MEMBERSHIP_PLAN_DELETE',
      resourceType: 'membership_plans',
      resourceId: id,
      details: { name: deleted.name },
      ipAddress: ip
    });

    return { message: 'Membership plan deleted successfully' };
  }
}

module.exports = new MembershipPlansService();
