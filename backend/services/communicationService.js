const pool = require('../db/pool');
const { InAppProvider, EmailProvider, WhatsAppProvider, SMSProvider } = require('./communicationProviders');
const { logAction } = require('../utils/audit');

const { DEFAULT_TEMPLATES, substitute } = require('./notificationTemplates');

class CommunicationService {
  constructor() {
    this.providers = {
      in_app: new InAppProvider(),
      email: new EmailProvider(),
      whatsapp: new WhatsAppProvider(),
      sms: new SMSProvider()
    };
  }

  /**
   * Safe variable substitution without code execution
   */
  substitute(templateStr, vars = {}) {
    return substitute(templateStr, vars);
  }

  /**
   * Main Event-Driven Dispatcher
   */
  async emitEvent(eventName, payload = {}) {
    const {
      tenantId,
      userId,
      recipientEmail,
      recipientPhone,
      variables = {},
      eventId = null,
      category = 'system',
      priority = 'normal',
      actionUrl = null,
      channels = null // If null, derives from preferences
    } = payload;

    if (!tenantId) {
      console.warn('CommunicationService: emitEvent called without tenantId');
      return { success: false, error: 'tenantId is required' };
    }

    // Run dispatch
    const dispatchPromise = this._processEventDispatch({
      eventName,
      tenantId,
      userId,
      recipientEmail,
      recipientPhone,
      variables,
      eventId,
      category,
      priority,
      actionUrl,
      channels
    });

    // In background or sync execution
    if (payload.sync) {
      const results = await dispatchPromise;
      return { queued: true, eventName, eventId, results };
    }

    dispatchPromise.catch(err => {
      console.error(`CommunicationService event '${eventName}' dispatch error:`, err.message);
    });

    return { queued: true, eventName, eventId, promise: dispatchPromise };
  }

  async _processEventDispatch({
    eventName,
    tenantId,
    userId,
    recipientEmail,
    recipientPhone,
    variables,
    eventId,
    category,
    priority,
    actionUrl,
    channels
  }) {
    // 1. Fetch Tenant and User info if missing
    let resolvedEmail = recipientEmail;
    let resolvedPhone = recipientPhone;
    let resolvedUserName = variables.user_name || variables.fullName || 'Member';
    let libraryName = variables.library_name || 'AI Library OS';

    if (tenantId && !variables.library_name) {
      const tRes = await pool.query(`SELECT name FROM tenants WHERE id = $1`, [tenantId]).catch(() => ({ rows: [] }));
      if (tRes.rows.length) {
        libraryName = tRes.rows[0].name;
      }
    }

    if (userId && (!resolvedEmail || !resolvedPhone)) {
      const uRes = await pool.query(
        `SELECT email, phone_number, full_name FROM users WHERE id = $1 AND tenant_id = $2`,
        [userId, tenantId]
      ).catch(() => ({ rows: [] }));

      if (uRes.rows.length) {
        resolvedEmail = resolvedEmail || uRes.rows[0].email;
        resolvedPhone = resolvedPhone || uRes.rows[0].phone_number;
        resolvedUserName = resolvedUserName !== 'Member' ? resolvedUserName : uRes.rows[0].full_name;
      }
    }

    const mergedVars = {
      library_name: libraryName,
      user_name: resolvedUserName,
      ...variables
    };

    // 2. Fetch User Notification Preferences
    let preferences = { in_app_enabled: true, email_enabled: true, whatsapp_enabled: true, sms_enabled: false };
    if (userId) {
      const prefRes = await pool.query(
        `SELECT in_app_enabled, email_enabled, whatsapp_enabled, sms_enabled FROM notification_preferences WHERE tenant_id = $1 AND user_id = $2`,
        [tenantId, userId]
      ).catch(() => ({ rows: [] }));

      if (prefRes.rows.length) {
        preferences = prefRes.rows[0];
      }
    }

    // 3. Determine Channels to Dispatch
    const isSecurityOrPayment = ['PAYMENT_SUCCESS', 'PAYMENT_FAILED', 'PASSWORD_RESET_REQUESTED', 'ACCOUNT_SECURITY_ALERT'].includes(eventName);

    const activeChannels = channels || [
      'in_app',
      preferences.email_enabled || isSecurityOrPayment ? 'email' : null,
      preferences.whatsapp_enabled ? 'whatsapp' : null,
      preferences.sms_enabled ? 'sms' : null
    ].filter(Boolean);

    // 4. Fetch Custom Template from DB or use Default
    const defaultTemplate = DEFAULT_TEMPLATES[eventName] || {
      in_app: { title: 'Library Alert', body: 'New notification from {{library_name}}.' },
      email: { subject: 'Library Notification — {{library_name}}', body: 'Hello {{user_name}},\n\nYou have a new notification from {{library_name}}.' },
      whatsapp: { body: 'Hello {{user_name}}! You have an update from {{library_name}}.' }
    };

    const customTemplatesRes = await pool.query(
      `SELECT channel, subject, template_body FROM communication_templates WHERE tenant_id = $1 AND event_name = $2 AND is_active = true`,
      [tenantId, eventName]
    ).catch(() => ({ rows: [] }));

    const templateMap = { ...defaultTemplate };
    for (const ct of customTemplatesRes.rows) {
      if (ct.channel === 'in_app') {
        templateMap.in_app = { title: ct.subject || 'Library Alert', body: ct.template_body };
      } else if (ct.channel === 'email') {
        templateMap.email = { subject: ct.subject || 'Notification', body: ct.template_body };
      } else if (ct.channel === 'whatsapp') {
        templateMap.whatsapp = { body: ct.template_body };
      } else if (ct.channel === 'sms') {
        templateMap.sms = { body: ct.template_body };
      }
    }

    const results = {};

    // 5. Deliver each channel safely
    for (const ch of activeChannels) {
      // Deduplication check if eventId supplied
      if (eventId) {
        const existingLog = await pool.query(
          `SELECT id, status FROM communication_logs WHERE event_id = $1 AND channel = $2 AND status = 'sent' LIMIT 1`,
          [eventId, ch]
        ).catch(() => ({ rows: [] }));

        if (existingLog.rows.length > 0) {
          results[ch] = { skipped: true, reason: 'duplicate_event' };
          continue;
        }
      }

      try {
        let sendRes = { success: false };
        let subject = '';
        let body = '';
        let recipient = '';

        if (ch === 'in_app' && userId) {
          const tpl = templateMap.in_app || { title: 'Library Alert', body: 'Notification' };
          subject = this.substitute(tpl.title, mergedVars);
          body = this.substitute(tpl.body, mergedVars);
          recipient = userId;

          sendRes = await this.providers.in_app.send({
            tenantId,
            userId,
            title: subject,
            message: body,
            category,
            priority,
            actionUrl
          });
        } else if (ch === 'email' && resolvedEmail) {
          const tpl = templateMap.email || { subject: 'Notification', body: 'Notification' };
          subject = this.substitute(tpl.subject, mergedVars);
          body = this.substitute(tpl.body, mergedVars);
          recipient = resolvedEmail;

          sendRes = await this.providers.email.send({
            recipient: resolvedEmail,
            subject,
            body,
            metadata: { eventName, tenantId, userId }
          });
        } else if (ch === 'whatsapp' && resolvedPhone) {
          const tpl = templateMap.whatsapp || { body: 'Notification' };
          body = this.substitute(tpl.body, mergedVars);
          recipient = resolvedPhone;

          sendRes = await this.providers.whatsapp.send({
            recipient: resolvedPhone,
            body,
            metadata: { eventName, tenantId, userId }
          });
        } else if (ch === 'sms' && resolvedPhone) {
          const tpl = templateMap.sms || { body: 'Notification' };
          body = this.substitute(tpl.body, mergedVars);
          recipient = resolvedPhone;

          sendRes = await this.providers.sms.send({
            recipient: resolvedPhone,
            body,
            metadata: { eventName, tenantId, userId }
          });
        }

        // Record Delivery Log
        const providerName = this.providers[ch]?.name || ch;
        await pool.query(
          `INSERT INTO communication_logs (
            tenant_id, user_id, event_id, event_name, channel, provider,
            recipient, subject, message_body, status, error_code, error_message, delivered_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
          [
            tenantId,
            userId || null,
            eventId || null,
            eventName,
            ch,
            providerName,
            recipient || null,
            subject || null,
            body ? body.slice(0, 500) : null,
            sendRes.success ? 'sent' : 'failed',
            sendRes.errorCode || null,
            sendRes.error || null,
            sendRes.deliveredAt || (sendRes.success ? new Date() : null)
          ]
        ).catch(e => console.warn('Could not record communication log:', e.message));

        results[ch] = sendRes;
      } catch (channelErr) {
        console.warn(`Channel ${ch} failed for event ${eventName}:`, channelErr.message);
        results[ch] = { success: false, error: channelErr.message };
      }
    }

    return results;
  }

  /**
   * Template Management & Preview
   */
  async getTemplates(tenantId) {
    const custom = await pool.query(
      `SELECT id, event_name AS "eventName", channel, subject, template_body AS "templateBody", version, is_active AS "isActive"
       FROM communication_templates
       WHERE tenant_id = $1
       ORDER BY event_name ASC, channel ASC`,
      [tenantId]
    ).catch(() => ({ rows: [] }));

    return {
      defaults: DEFAULT_TEMPLATES,
      customTemplates: custom.rows
    };
  }

  renderPreview(templateStr, vars = {}) {
    return this.substitute(templateStr, vars);
  }

  /**
   * Provider Health
   */
  getProviderHealth() {
    return {
      inApp: this.providers.in_app.getStatus(),
      email: this.providers.email.getStatus(),
      whatsapp: this.providers.whatsapp.getStatus(),
      sms: this.providers.sms.getStatus()
    };
  }

  /**
   * Send Test Message for Admin Verification
   */
  async sendTestMessage({ tenantId, channel, recipient, content }) {
    const provider = this.providers[channel];
    if (!provider) {
      throw { status: 400, message: `Unsupported communication channel: ${channel}` };
    }

    return await provider.send({
      recipient,
      subject: 'Test Notification — AI Library OS',
      body: content || 'This is a test notification from the AI Library OS communication engine.',
      tenantId,
      userId: recipient
    });
  }

  /**
   * Delivery Logs Telemetry
   */
  async getDeliveryLogs(tenantId, { limit = 50, channel = null } = {}) {
    let query = `
      SELECT id, event_name AS "eventName", channel, provider, recipient,
             subject, status, attempts, error_code AS "errorCode", error_message AS "errorMessage",
             sent_at AS "sentAt", delivered_at AS "deliveredAt"
      FROM communication_logs
      WHERE tenant_id = $1
    `;
    const params = [tenantId];
    if (channel && channel !== 'all') {
      query += ` AND channel = $2`;
      params.push(channel);
    }
    query += ` ORDER BY created_at DESC LIMIT ${parseInt(limit, 10) || 50}`;

    const res = await pool.query(query, params).catch(() => ({ rows: [] }));
    return res.rows;
  }
}

const communicationService = new CommunicationService();

module.exports = communicationService;
