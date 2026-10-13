const notificationsService = require('./notifications.service');

/**
 * Notifications Controller
 * Single Responsibility: HTTP parameter extraction and response formatting for notification endpoints.
 */
class NotificationsController {
  async getUnreadCount(req, res) {
    try {
      const unreadCount = await notificationsService.getUnreadCount(req.tenantId, req.user);
      res.json({ unreadCount });
    } catch (err) {
      console.error('Unread count error:', err);
      res.status(500).json({ error: 'Internal server error calculating unread count' });
    }
  }

  async listNotifications(req, res) {
    const { tab, category, priority, search } = req.query;
    try {
      const notifs = await notificationsService.listNotifications(req.tenantId, req.user, { tab, category, priority, search });
      res.json(notifs);
    } catch (err) {
      console.error('List notifications error:', err);
      res.status(500).json({ error: 'Internal server error listing notifications' });
    }
  }

  async sendNotification(req, res) {
    const { recipientId, memberId, channel, title, message, type, category, priority, actionUrl } = req.body;
    if (!message) {
      return res.status(400).json({ error: 'Notification message is required' });
    }

    try {
      const notif = await notificationsService.sendNotification(req.tenantId, req.user.userId, {
        recipientId,
        memberId,
        channel,
        title,
        message,
        type,
        category,
        priority,
        actionUrl
      }, req.ip);
      res.status(201).json(notif);
    } catch (err) {
      console.error('Send notification error:', err);
      res.status(500).json({ error: 'Internal server error sending notification' });
    }
  }

  async markAsRead(req, res) {
    try {
      const notif = await notificationsService.markAsRead(req.params.id, req.tenantId);
      if (!notif) return res.status(404).json({ error: 'Notification not found' });
      res.json(notif);
    } catch (err) {
      res.status(500).json({ error: 'Internal server error marking notification as read' });
    }
  }

  async markAllAsRead(req, res) {
    try {
      const result = await notificationsService.markAllAsRead(req.tenantId, req.user);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: 'Internal server error marking all notifications as read' });
    }
  }

  async deleteNotification(req, res) {
    try {
      await notificationsService.deleteNotification(req.params.id, req.tenantId);
      res.json({ id: req.params.id, deleted: true });
    } catch (err) {
      res.status(500).json({ error: 'Internal server error deleting notification' });
    }
  }

  async sendBatchOverdue(req, res) {
    try {
      const result = await notificationsService.sendBatchOverdue(req.tenantId);
      res.status(201).json(result);
    } catch (err) {
      console.error('Batch overdue error:', err);
      res.status(500).json({ error: 'Internal server error running batch overdue reminders' });
    }
  }

  async sendOverdueReminder(req, res) {
    const { circulationId, memberId } = req.body;
    try {
      const result = await notificationsService.sendOverdueReminder(req.tenantId, req.user.userId, { circulationId, memberId }, req.ip);
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.status(201).json(result);
    } catch (err) {
      console.error('Send overdue reminder error:', err);
      res.status(500).json({ error: 'Internal server error sending overdue reminder' });
    }
  }

  async getPreferences(req, res) {
    try {
      const prefs = await notificationsService.getPreferences(req.tenantId, req.user.userId);
      res.json(prefs);
    } catch (err) {
      res.status(500).json({ error: 'Internal server error fetching notification preferences' });
    }
  }

  async updatePreferences(req, res) {
    const { inAppEnabled, emailEnabled, whatsappEnabled, pushEnabled, smsEnabled } = req.body;
    try {
      const result = await notificationsService.updatePreferences(req.tenantId, req.user.userId, {
        inAppEnabled,
        emailEnabled,
        whatsappEnabled,
        pushEnabled,
        smsEnabled
      });
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: 'Internal server error saving notification preferences' });
    }
  }

  async getTemplates(req, res) {
    try {
      const templates = await notificationsService.getTemplates(req.tenantId);
      res.json(templates);
    } catch (err) {
      console.error('Fetch templates error:', err);
      res.status(500).json({ error: 'Internal server error fetching communication templates' });
    }
  }

  renderPreview(req, res) {
    const { template, variables } = req.body || {};
    if (!template) {
      return res.status(400).json({ error: 'Template string is required' });
    }
    const rendered = notificationsService.renderTemplatePreview(template, variables);
    res.json({ rendered });
  }

  getProviders(req, res) {
    const providers = notificationsService.getProviderHealth();
    res.json(providers);
  }

  async verifyProvider(req, res) {
    const channel = req.query.channel || req.body?.channel || 'email';
    try {
      const result = await notificationsService.verifyProvider(channel);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message || 'Provider verification error' });
    }
  }

  async testProvider(req, res) {
    const { channel, recipient, content } = req.body || {};
    if (!channel || !recipient) {
      return res.status(400).json({ error: 'channel and recipient are required' });
    }

    try {
      const result = await notificationsService.testProvider(req.tenantId, req.user.userId, { channel, recipient, content });
      res.json(result);
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message || 'Failed sending test message' });
    }
  }

  async getDeliveryLogs(req, res) {
    try {
      const logs = await notificationsService.getDeliveryLogs(req.tenantId, {
        limit: req.query.limit,
        channel: req.query.channel
      });
      res.json(logs);
    } catch (err) {
      console.error('Fetch delivery logs error:', err);
      res.status(500).json({ error: 'Internal server error fetching delivery logs' });
    }
  }
}

module.exports = new NotificationsController();
