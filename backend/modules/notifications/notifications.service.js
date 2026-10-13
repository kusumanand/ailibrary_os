const notificationsRepository = require('./notifications.repository');
const { logAction } = require('../../utils/audit');

/**
 * Notifications Service
 * Single Responsibility: Business logic for dispatching alerts, managing unread status, overdue jobs, and communication provider delegations.
 */
class NotificationsService {
  async getUnreadCount(tenantId, user) {
    const isMemberOrGuest = user?.role === 'member' || user?.role === 'guest';
    return notificationsRepository.getUnreadCount(tenantId, user.userId, isMemberOrGuest);
  }

  async listNotifications(tenantId, user, filters) {
    const isMemberOrGuest = user?.role === 'member' || user?.role === 'guest';
    return notificationsRepository.listNotifications(tenantId, user.userId, isMemberOrGuest, filters);
  }

  async sendNotification(tenantId, userId, data, ip) {
    const targetUser = data.recipientId || data.memberId;
    const notifTitle = data.title || 'Library Alert';
    const notifType = data.type || 'info';
    const notifCategory = data.category || 'circulation';
    const notifPriority = data.priority || 'normal';

    const notif = await notificationsRepository.createNotification(tenantId, {
      recipientId: targetUser,
      type: notifType,
      category: notifCategory,
      priority: notifPriority,
      title: notifTitle,
      message: data.message,
      actionUrl: data.actionUrl
    });

    if (data.channel) {
      await notificationsRepository.logLegacyNotification(tenantId, targetUser || userId, data.channel, notifTitle, data.message);
    }

    await logAction({
      tenantId,
      userId,
      action: 'NOTIFICATION_CREATE',
      resourceType: 'notifications',
      resourceId: notif.id,
      details: { title: notifTitle, category: notifCategory },
      ipAddress: ip
    });

    return notif;
  }

  async markAsRead(id, tenantId) {
    return notificationsRepository.markAsRead(id, tenantId);
  }

  async markAllAsRead(tenantId, user) {
    const isMemberOrGuest = user?.role === 'member' || user?.role === 'guest';
    await notificationsRepository.markAllAsRead(tenantId, user.userId, isMemberOrGuest);
    return { message: 'All notifications marked as read' };
  }

  async deleteNotification(id, tenantId) {
    return notificationsRepository.deleteNotification(id, tenantId);
  }

  async sendBatchOverdue(tenantId) {
    const overdueRows = await notificationsRepository.getOverdueLoans(tenantId);
    if (overdueRows.length === 0) {
      return { created: [] };
    }

    const created = [];
    for (const row of overdueRows) {
      const notif = await notificationsRepository.createNotification(tenantId, {
        recipientId: row.member_id,
        type: 'warning',
        category: 'circulation',
        priority: 'high',
        title: 'Overdue Book Reminder',
        message: `Reminder: "${row.book_title}" is past its due date. Please return it to avoid additional fine charges.`,
        actionUrl: '/circulation'
      });
      created.push(notif);
    }

    return { created };
  }

  async sendOverdueReminder(tenantId, userId, { circulationId, memberId }, ip) {
    let targetMemberId = memberId;
    let bookTitle = 'your borrowed book';

    if (circulationId) {
      const circ = await notificationsRepository.getCirculationInfo(circulationId, tenantId);
      if (circ) {
        targetMemberId = circ.member_id;
        bookTitle = circ.title;
      }
    }

    if (!targetMemberId) {
      return { error: 'circulationId or memberId is required', status: 400 };
    }

    const notif = await notificationsRepository.createNotification(tenantId, {
      recipientId: targetMemberId,
      type: 'warning',
      category: 'circulation',
      priority: 'high',
      title: 'Overdue Book Reminder',
      message: `Reminder: "${bookTitle}" is currently overdue. Please return it to the circulation desk.`,
      actionUrl: '/circulation'
    });

    await logAction({
      tenantId,
      userId,
      action: 'OVERDUE_REMINDER_SENT',
      resourceType: 'notifications',
      resourceId: notif.id,
      details: { memberId: targetMemberId, circulationId },
      ipAddress: ip
    });

    return { success: true, notification: notif };
  }

  async getPreferences(tenantId, userId) {
    const prefs = await notificationsRepository.getPreferences(tenantId, userId);
    return prefs || { inAppEnabled: true, emailEnabled: true, whatsappEnabled: true, pushEnabled: true, smsEnabled: false };
  }

  async updatePreferences(tenantId, userId, data) {
    return notificationsRepository.upsertPreferences(tenantId, userId, data);
  }

  async getTemplates(tenantId) {
    const communicationService = require('../../services/communicationService');
    return communicationService.getTemplates(tenantId);
  }

  renderTemplatePreview(template, variables) {
    const communicationService = require('../../services/communicationService');
    return communicationService.renderPreview(template, variables || {});
  }

  getProviderHealth() {
    const communicationService = require('../../services/communicationService');
    return communicationService.getProviderHealth();
  }

  async verifyProvider(channel = 'email') {
    const communicationService = require('../../services/communicationService');
    return await communicationService.verifyProvider(channel);
  }

  async testProvider(tenantId, userId, { channel, recipient, content }) {
    const communicationService = require('../../services/communicationService');
    const result = await communicationService.sendTestMessage({
      tenantId,
      channel,
      recipient,
      content
    });

    await logAction({
      tenantId,
      userId,
      action: 'PROVIDER_TESTED',
      resourceType: 'communication_providers',
      resourceId: channel,
      details: { channel, success: result.success }
    });

    return result;
  }

  async getDeliveryLogs(tenantId, params) {
    const communicationService = require('../../services/communicationService');
    return communicationService.getDeliveryLogs(tenantId, params);
  }
}

module.exports = new NotificationsService();
