const pool = require('../../db/pool');

/**
 * Notifications Repository
 * Single Responsibility: Database queries and state persistence for notifications, preferences, and delivery logs.
 */
class NotificationsRepository {
  async getUnreadCount(tenantId, userId, isMemberOrGuest) {
    const roleFilter = isMemberOrGuest
      ? `AND (recipient_id = $2 OR (recipient_id IS NULL AND category IN ('circulation', 'general', 'announcement') AND type NOT IN ('budget', 'procurement', 'erp', 'security', 'billing', 'staff')))`
      : `AND (recipient_id = $2 OR recipient_id IS NULL)`;

    const result = await pool.query(
      `SELECT COUNT(*) AS "unreadCount"
       FROM notifications
       WHERE tenant_id = $1 ${roleFilter} AND is_read = false`,
      [tenantId, userId]
    );

    const countLogs = await pool.query(
      `SELECT COUNT(*) AS "unreadLogs"
       FROM notification_logs
       WHERE tenant_id = $1 AND (user_id = $2 OR user_id IS NULL) AND status != 'read'`,
      [tenantId, userId]
    ).catch(() => ({ rows: [{ unreadLogs: 0 }] }));

    return (parseInt(result.rows[0].unreadCount, 10) || 0) + (parseInt(countLogs.rows[0].unreadLogs, 10) || 0);
  }

  async listNotifications(tenantId, userId, isMemberOrGuest, { tab, category, priority, search }) {
    let whereClause = isMemberOrGuest
      ? `WHERE n.tenant_id = $1 AND (n.recipient_id = $2 OR (n.recipient_id IS NULL AND n.category IN ('circulation', 'general', 'announcement') AND n.type NOT IN ('budget', 'procurement', 'erp', 'security', 'billing', 'staff')))`
      : `WHERE n.tenant_id = $1 AND (n.recipient_id = $2 OR n.recipient_id IS NULL)`;
    const queryParams = [tenantId, userId];
    let paramIndex = 3;

    if (tab === 'unread') {
      whereClause += ` AND n.is_read = false`;
    } else if (tab === 'alerts') {
      whereClause += ` AND (n.type = 'warning' OR n.type = 'critical' OR n.priority = 'high' OR n.priority = 'critical')`;
    } else if (tab === 'reminders') {
      whereClause += ` AND (n.type = 'reminder' OR n.category = 'circulation')`;
    } else if (tab === 'system') {
      whereClause += ` AND (n.type = 'system' OR n.category = 'system' OR n.category = 'security')`;
    }

    if (category && category !== 'all') {
      whereClause += ` AND n.category = $${paramIndex}`;
      queryParams.push(category);
      paramIndex++;
    }

    if (priority && priority !== 'all') {
      whereClause += ` AND n.priority = $${paramIndex}`;
      queryParams.push(priority);
      paramIndex++;
    }

    if (search && search.trim()) {
      whereClause += ` AND (n.title ILIKE $${paramIndex} OR n.message ILIKE $${paramIndex})`;
      queryParams.push(`%${search.trim()}%`);
      paramIndex++;
    }

    const result = await pool.query(
      `SELECT n.id, n.type, n.category, n.priority, n.title, n.message,
              n.action_url AS "actionUrl", n.is_read AS "isRead", n.created_at AS "createdAt",
              br.name AS "branchName"
       FROM notifications n
       LEFT JOIN branches br ON br.id = n.branch_id
       ${whereClause}
       ORDER BY n.created_at DESC
       LIMIT 100`,
      queryParams
    );

    if (result.rows.length === 0 && (!tab || tab === 'all')) {
      const logsResult = await pool.query(
        `SELECT nl.id, nl.channel, nl.subject AS title, nl.message,
                nl.sent_at AS "createdAt", (nl.status = 'read') AS "isRead",
                'info' AS type, 'circulation' AS category, 'normal' AS priority
         FROM notification_logs nl
         WHERE nl.tenant_id = $1 AND (nl.user_id = $2 OR nl.user_id IS NULL)
         ORDER BY nl.sent_at DESC
         LIMIT 50`,
        [tenantId, userId]
      ).catch(() => ({ rows: [] }));

      return logsResult.rows;
    }

    return result.rows;
  }

  async createNotification(tenantId, { recipientId, type, category, priority, title, message, actionUrl }) {
    const result = await pool.query(
      `INSERT INTO notifications (tenant_id, recipient_id, type, category, priority, title, message, action_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, type, category, priority, title, message, action_url AS "actionUrl", is_read AS "isRead", created_at AS "createdAt"`,
      [tenantId, recipientId || null, type, category, priority, title, message, actionUrl || null]
    );
    return result.rows[0];
  }

  async logLegacyNotification(tenantId, userId, channel, subject, message) {
    await pool.query(
      `INSERT INTO notification_logs (tenant_id, user_id, channel, subject, message, status)
       VALUES ($1, $2, $3, $4, $5, 'sent')`,
      [tenantId, userId, channel, subject, message]
    ).catch(() => null);
  }

  async markAsRead(id, tenantId) {
    const result = await pool.query(
      `UPDATE notifications
       SET is_read = true, read_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND tenant_id = $2
       RETURNING id, is_read AS "isRead", 'read' AS status`,
      [id, tenantId]
    );

    await pool.query(
      `UPDATE notification_logs SET status = 'read' WHERE id = $1 AND tenant_id = $2`,
      [id, tenantId]
    ).catch(() => null);

    return result.rows[0] || null;
  }

  async markAllAsRead(tenantId, userId, isMemberOrGuest) {
    const roleFilter = isMemberOrGuest
      ? `AND (recipient_id = $2 OR (recipient_id IS NULL AND category IN ('circulation', 'general', 'announcement') AND type NOT IN ('budget', 'procurement', 'erp', 'security', 'billing', 'staff')))`
      : `AND (recipient_id = $2 OR recipient_id IS NULL)`;

    await pool.query(
      `UPDATE notifications
       SET is_read = true, read_at = CURRENT_TIMESTAMP
       WHERE tenant_id = $1 ${roleFilter} AND is_read = false`,
      [tenantId, userId]
    );

    await pool.query(
      `UPDATE notification_logs
       SET status = 'read'
       WHERE tenant_id = $1 AND (user_id = $2 OR user_id IS NULL) AND status != 'read'`,
      [tenantId, userId]
    ).catch(() => null);
  }

  async deleteNotification(id, tenantId) {
    const result = await pool.query(
      `DELETE FROM notifications WHERE id = $1 AND tenant_id = $2 RETURNING id`,
      [id, tenantId]
    );

    await pool.query(
      `DELETE FROM notification_logs WHERE id = $1 AND tenant_id = $2`,
      [id, tenantId]
    ).catch(() => null);

    return result.rows.length > 0;
  }

  async getOverdueLoans(tenantId) {
    const overdueResult = await pool.query(
      `SELECT cr.member_id, b.title AS book_title
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       WHERE cr.tenant_id = $1 AND cr.status = 'issued' AND cr.due_date < CURRENT_DATE`,
      [tenantId]
    );
    return overdueResult.rows;
  }

  async getCirculationInfo(circulationId, tenantId) {
    const circRes = await pool.query(
      `SELECT cr.member_id, b.title
       FROM circulation_records cr
       JOIN book_copies bc ON bc.id = cr.copy_id
       JOIN books b ON b.id = bc.book_id
       WHERE cr.id = $1 AND cr.tenant_id = $2`,
      [circulationId, tenantId]
    );
    return circRes.rows[0] || null;
  }

  async getPreferences(tenantId, userId) {
    const result = await pool.query(
      `SELECT in_app_enabled AS "inAppEnabled", email_enabled AS "emailEnabled",
              whatsapp_enabled AS "whatsappEnabled", push_enabled AS "pushEnabled", sms_enabled AS "smsEnabled"
       FROM notification_preferences
       WHERE tenant_id = $1 AND user_id = $2`,
      [tenantId, userId]
    );
    return result.rows[0] || null;
  }

  async upsertPreferences(tenantId, userId, { inAppEnabled, emailEnabled, whatsappEnabled, pushEnabled, smsEnabled }) {
    const result = await pool.query(
      `INSERT INTO notification_preferences (tenant_id, user_id, in_app_enabled, email_enabled, whatsapp_enabled, push_enabled, sms_enabled)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (tenant_id, user_id) DO UPDATE
       SET in_app_enabled = EXCLUDED.in_app_enabled,
           email_enabled = EXCLUDED.email_enabled,
           whatsapp_enabled = EXCLUDED.whatsapp_enabled,
           push_enabled = EXCLUDED.push_enabled,
           sms_enabled = EXCLUDED.sms_enabled,
           updated_at = CURRENT_TIMESTAMP
       RETURNING in_app_enabled AS "inAppEnabled", email_enabled AS "emailEnabled", whatsapp_enabled AS "whatsappEnabled", push_enabled AS "pushEnabled", sms_enabled AS "smsEnabled"`,
      [tenantId, userId, inAppEnabled ?? true, emailEnabled ?? true, whatsappEnabled ?? true, pushEnabled ?? true, smsEnabled ?? false]
    );
    return result.rows[0];
  }
}

module.exports = new NotificationsRepository();
