const auditService = require('./audit.service');
const { ROLE_PERMISSIONS, normalizeRole } = require('../../middleware/rbac');

/**
 * Audit Controller
 * Single Responsibility: HTTP request extraction, permission validation, and JSON responses for audit/security.
 */
class AuditController {
  async getDashboard(req, res) {
    try {
      const branchId = req.query.branchId || req.branchId || null;
      const data = await auditService.getDashboard(req.tenantId, branchId);
      res.json(data);
    } catch (err) {
      console.error('Security dashboard error:', err);
      res.status(500).json({ error: 'Internal server error calculating security KPIs' });
    }
  }

  async listLogs(req, res) {
    const isPlatformWide = normalizeRole(req.user.role) === 'super_admin' && !req.tenantId;
    if (isPlatformWide && !ROLE_PERMISSIONS[normalizeRole(req.user.role)].has('PLATFORM_AUDIT_LOGS')) {
      return res.status(403).json({ error: 'Missing required permission: PLATFORM_AUDIT_LOGS' });
    }

    const { tab, module: modFilter, severity, search, branchId: queryBranchId, page, limit } = req.query;
    const branchId = queryBranchId || req.branchId || null;

    try {
      const logs = await auditService.listLogs({
        tenantId: req.tenantId,
        isPlatformWide,
        tab,
        modFilter,
        severity,
        search,
        branchId,
        page,
        limit
      });
      res.json(logs);
    } catch (err) {
      console.error('List audit logs error:', err);
      res.status(500).json({ error: 'Internal server error listing audit logs' });
    }
  }

  async listSessions(req, res) {
    try {
      const sessions = await auditService.listSessions(req.tenantId, req.user, req.ip);
      res.json(sessions);
    } catch (err) {
      console.error('List sessions error:', err);
      res.status(500).json({ error: 'Internal server error listing active sessions' });
    }
  }

  async revokeSession(req, res) {
    try {
      const result = await auditService.revokeSession(req.tenantId, req.user.userId, req.params.id, req.ip);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: 'Internal server error revoking session' });
    }
  }

  async exportCsv(req, res) {
    try {
      const branchId = req.branchId || req.query.branchId || null;
      const csv = await auditService.exportCsv(req.tenantId, req.user.userId, req.ip, branchId);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="audit_logs_export.csv"');
      res.send(csv);
    } catch (err) {
      res.status(500).json({ error: 'Failed exporting audit CSV' });
    }
  }

  async getSettings(req, res) {
    try {
      const settings = await auditService.getSettings(req.tenantId);
      res.json(settings);
    } catch (err) {
      res.status(500).json({ error: 'Internal server error fetching security settings' });
    }
  }

  async updateSettings(req, res) {
    const { maxFailedLogins, accountLockMinutes, sessionTimeoutMinutes, auditRetentionDays } = req.body;
    try {
      const settings = await auditService.updateSettings(req.tenantId, req.user.userId, {
        maxFailedLogins,
        accountLockMinutes,
        sessionTimeoutMinutes,
        auditRetentionDays
      }, req.ip);
      res.json(settings);
    } catch (err) {
      res.status(500).json({ error: 'Internal server error saving security settings' });
    }
  }
}

module.exports = new AuditController();
