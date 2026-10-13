const settingsRepository = require('./settings.repository');
const auditService = require('../audit/audit.service');
const { logAction } = require('../../utils/audit');

/**
 * Settings Service
 * Single Responsibility: Business logic for library policies, membership tiers, holiday schedules, security settings, and backup exports.
 */
class SettingsService {
  async getSettings(tenantId) {
    return settingsRepository.getSettings(tenantId);
  }

  async updateSettings(tenantId, userId, data, ip) {
    const updated = await settingsRepository.updateSettings(tenantId, data);
    await logAction({
      tenantId,
      userId,
      action: 'SETTINGS_UPDATE',
      resourceType: 'tenant_settings',
      resourceId: tenantId,
      details: data,
      ipAddress: ip
    });
    return updated;
  }

  async getSecuritySettings(tenantId) {
    return auditService.getSettings(tenantId);
  }

  async updateSecuritySettings(tenantId, userId, data, ip) {
    return auditService.updateSettings(tenantId, userId, data, ip);
  }

  async addHoliday(tenantId, holidayData) {
    return settingsRepository.addHoliday(tenantId, holidayData);
  }

  async removeHoliday(tenantId, date) {
    return settingsRepository.removeHoliday(tenantId, date);
  }

  async listMembershipPlans(tenantId) {
    return settingsRepository.listMembershipPlans(tenantId);
  }

  async createMembershipPlan(tenantId, userId, data, ip) {
    const plan = await settingsRepository.createMembershipPlan(tenantId, data);
    await logAction({
      tenantId,
      userId,
      action: 'MEMBERSHIP_PLAN_CREATE',
      resourceType: 'membership_plans',
      resourceId: plan.id,
      details: data,
      ipAddress: ip
    });
    return plan;
  }

  async updateMembershipPlan(tenantId, userId, planId, data, ip) {
    const existing = await settingsRepository.getMembershipPlanById(tenantId, planId);
    if (!existing) {
      return { error: 'Membership plan not found', status: 404 };
    }

    const updated = await settingsRepository.updateMembershipPlan(tenantId, planId, data);
    if (!updated) {
      return { error: 'Membership plan not found', status: 404 };
    }

    await logAction({
      tenantId,
      userId,
      action: 'MEMBERSHIP_PLAN_UPDATE',
      resourceType: 'membership_plans',
      resourceId: planId,
      details: { name: updated.name },
      ipAddress: ip
    });

    return { data: updated };
  }

  async deleteMembershipPlan(tenantId, userId, planId, ip) {
    const existing = await settingsRepository.getMembershipPlanById(tenantId, planId);
    if (!existing) {
      return { error: 'Membership plan not found', status: 404 };
    }

    const enrolledCount = await settingsRepository.countPlanMembers(tenantId, planId);
    if (enrolledCount > 0) {
      return {
        error: 'Cannot delete a plan that active members are currently enrolled in. Reassign those members first.',
        status: 409
      };
    }

    await settingsRepository.deleteMembershipPlan(tenantId, planId);

    await logAction({
      tenantId,
      userId,
      action: 'MEMBERSHIP_PLAN_DELETE',
      resourceType: 'membership_plans',
      resourceId: planId,
      details: { name: existing.name },
      ipAddress: ip
    });

    return { success: true, id: planId, deleted: true, message: 'Membership plan deleted successfully' };
  }

  async exportBackup(tenantId) {
    const data = await settingsRepository.getBackupData(tenantId);
    return {
      message: 'System backup dump generated successfully',
      backup: {
        tenantId,
        exportedAt: new Date().toISOString(),
        version: '2.5.0-settings-engine',
        summary: {
          totalBooks: data.books.length,
          totalUsers: data.users.length,
          totalCirculationRecords: data.circulation.length,
          totalAuditLogs: data.auditLogs.length
        },
        data
      }
    };
  }
}

module.exports = new SettingsService();
