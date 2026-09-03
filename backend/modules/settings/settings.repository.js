const pool = require('../../db/pool');

/**
 * Settings Repository
 * Single Responsibility: Database persistence for tenant configuration, holidays, membership plans, and backup dumps.
 */
class SettingsRepository {
  async getDashboardData(tenantId) {
    const [setRes, branchRes, planRes] = await Promise.all([
      pool.query('SELECT * FROM tenant_settings WHERE tenant_id = $1', [tenantId]),
      pool.query('SELECT COUNT(*) AS count FROM branches WHERE tenant_id = $1', [tenantId]),
      pool.query('SELECT COUNT(*) AS count FROM membership_plans WHERE tenant_id = $1', [tenantId])
    ]);
    return {
      settings: setRes.rows[0] || {},
      branchCount: parseInt(branchRes.rows[0]?.count, 10) || 1,
      planCount: parseInt(planRes.rows[0]?.count, 10) || 3
    };
  }

  async getSettings(tenantId) {
    const result = await pool.query(
      `SELECT tenant_id AS "tenantId", library_name AS "libraryName", code, description,
              email, phone, website, address, city, state, country, timezone, currency,
              date_format AS "dateFormat", time_format AS "timeFormat",
              opening_time AS "openingTime", closing_time AS "closingTime",
              fine_grace_period_days AS "fineGracePeriodDays", max_renewals AS "maxRenewals",
              barcode_prefix AS "barcodePrefix", auto_generate_barcode AS "autoGenerateBarcode",
              holidays, email_notifications_enabled AS "emailNotificationsEnabled",
              sms_notifications_enabled AS "smsNotificationsEnabled",
              whatsapp_notifications_enabled AS "whatsappNotificationsEnabled",
              ai_enabled AS "aiEnabled", drm_enabled AS "drmEnabled",
              max_concurrent_sessions AS "maxConcurrentSessions",
              heartbeat_timeout_minutes AS "heartbeatTimeoutMinutes",
              max_digital_borrow_days AS "maxDigitalBorrowDays",
              watermark_enabled AS "watermarkEnabled",
              restrict_clipboard AS "restrictClipboard",
              offline_lease_enabled AS "offlineLeaseEnabled",
              fiscal_year_start AS "fiscalYearStart",
              po_approval_threshold AS "poApprovalThreshold",
              default_tax_rate AS "defaultTaxRate",
              strict_budget_lock AS "strictBudgetLock",
              auto_encumber_funds AS "autoEncumberFunds",
              default_payment_terms AS "defaultPaymentTerms",
              ai_auto_catalog AS "aiAutoCatalog",
              ai_overdue_risk_scoring AS "aiOverdueRiskScoring",
              ai_recommendations AS "aiRecommendations",
              ai_semantic_search AS "aiSemanticSearch",
              ai_insight_cadence AS "aiInsightCadence",
              max_books_per_member AS "maxBooksPerMember",
              default_loan_period_days AS "defaultLoanPeriodDays",
              max_reservations_per_member AS "maxReservationsPerMember",
              member_self_registration_enabled AS "memberSelfRegistrationEnabled",
              member_auto_approval_enabled AS "memberAutoApprovalEnabled",
              member_id_prefix AS "memberIdPrefix",
              primary_color AS "primaryColor",
              logo_url AS "logoUrl",
              ui_density AS "uiDensity"
       FROM tenant_settings WHERE tenant_id = $1`,
      [tenantId]
    );

    if (result.rows.length === 0) {
      const created = await pool.query(
        `INSERT INTO tenant_settings (tenant_id, library_name)
         SELECT $1, name FROM tenants WHERE id = $1
         ON CONFLICT (tenant_id) DO NOTHING
         RETURNING tenant_id AS "tenantId", library_name AS "libraryName", code, description,
                   email, phone, website, address, city, state, country, timezone, currency,
                   date_format AS "dateFormat", time_format AS "timeFormat",
                   opening_time AS "openingTime", closing_time AS "closingTime",
                   fine_grace_period_days AS "fineGracePeriodDays", max_renewals AS "maxRenewals",
                   barcode_prefix AS "barcodePrefix", auto_generate_barcode AS "autoGenerateBarcode",
                   holidays, email_notifications_enabled AS "emailNotificationsEnabled",
                   sms_notifications_enabled AS "smsNotificationsEnabled",
                   whatsapp_notifications_enabled AS "whatsappNotificationsEnabled",
                   ai_enabled AS "aiEnabled", drm_enabled AS "drmEnabled",
                   max_concurrent_sessions AS "maxConcurrentSessions",
                   heartbeat_timeout_minutes AS "heartbeatTimeoutMinutes",
                   max_digital_borrow_days AS "maxDigitalBorrowDays",
                   watermark_enabled AS "watermarkEnabled",
                   restrict_clipboard AS "restrictClipboard",
                   offline_lease_enabled AS "offlineLeaseEnabled",
                   fiscal_year_start AS "fiscalYearStart",
                   po_approval_threshold AS "poApprovalThreshold",
                   default_tax_rate AS "defaultTaxRate",
                   strict_budget_lock AS "strictBudgetLock",
                   auto_encumber_funds AS "autoEncumberFunds",
                   default_payment_terms AS "defaultPaymentTerms",
                   ai_auto_catalog AS "aiAutoCatalog",
                   ai_overdue_risk_scoring AS "aiOverdueRiskScoring",
                   ai_recommendations AS "aiRecommendations",
                   ai_semantic_search AS "aiSemanticSearch",
                   ai_insight_cadence AS "aiInsightCadence",
                   max_books_per_member AS "maxBooksPerMember",
                   default_loan_period_days AS "defaultLoanPeriodDays",
                   max_reservations_per_member AS "maxReservationsPerMember",
                   member_self_registration_enabled AS "memberSelfRegistrationEnabled",
                   member_auto_approval_enabled AS "memberAutoApprovalEnabled",
                   member_id_prefix AS "memberIdPrefix",
                   primary_color AS "primaryColor",
                   logo_url AS "logoUrl",
                   ui_density AS "uiDensity"`,
        [tenantId]
      );
      return created.rows[0] ? this._formatSettings(created.rows[0]) : null;
    }

    return this._formatSettings(result.rows[0]);
  }

  _formatSettings(row) {
    if (!row) return null;
    return {
      ...row,
      poApprovalThreshold: parseFloat(row.poApprovalThreshold || 50000),
      defaultTaxRate: parseFloat(row.defaultTaxRate || 18)
    };
  }

  async updateSettings(tenantId, d) {
    const result = await pool.query(
      `UPDATE tenant_settings SET
         library_name = COALESCE($1, library_name),
         code = COALESCE($2, code),
         description = COALESCE($3, description),
         email = COALESCE($4, email),
         phone = COALESCE($5, phone),
         website = COALESCE($6, website),
         address = COALESCE($7, address),
         city = COALESCE($8, city),
         state = COALESCE($9, state),
         country = COALESCE($10, country),
         timezone = COALESCE($11, timezone),
         currency = COALESCE($12, currency),
         date_format = COALESCE($13, date_format),
         time_format = COALESCE($14, time_format),
         opening_time = COALESCE($15, opening_time),
         closing_time = COALESCE($16, closing_time),
         fine_grace_period_days = COALESCE($17, fine_grace_period_days),
         max_renewals = COALESCE($18, max_renewals),
         barcode_prefix = COALESCE($19, barcode_prefix),
         auto_generate_barcode = COALESCE($20, auto_generate_barcode),
         email_notifications_enabled = COALESCE($21, email_notifications_enabled),
         sms_notifications_enabled = COALESCE($22, sms_notifications_enabled),
         whatsapp_notifications_enabled = COALESCE($23, whatsapp_notifications_enabled),
         ai_enabled = COALESCE($24, ai_enabled),
         drm_enabled = COALESCE($25, drm_enabled),
         max_concurrent_sessions = COALESCE($26, max_concurrent_sessions),
         heartbeat_timeout_minutes = COALESCE($27, heartbeat_timeout_minutes),
         max_digital_borrow_days = COALESCE($28, max_digital_borrow_days),
         watermark_enabled = COALESCE($29, watermark_enabled),
         restrict_clipboard = COALESCE($30, restrict_clipboard),
         offline_lease_enabled = COALESCE($31, offline_lease_enabled),
         fiscal_year_start = COALESCE($32, fiscal_year_start),
         po_approval_threshold = COALESCE($33, po_approval_threshold),
         default_tax_rate = COALESCE($34, default_tax_rate),
         strict_budget_lock = COALESCE($35, strict_budget_lock),
         auto_encumber_funds = COALESCE($36, auto_encumber_funds),
         default_payment_terms = COALESCE($37, default_payment_terms),
         ai_auto_catalog = COALESCE($38, ai_auto_catalog),
         ai_overdue_risk_scoring = COALESCE($39, ai_overdue_risk_scoring),
         ai_recommendations = COALESCE($40, ai_recommendations),
         ai_semantic_search = COALESCE($41, ai_semantic_search),
         ai_insight_cadence = COALESCE($42, ai_insight_cadence),
         max_books_per_member = COALESCE($43, max_books_per_member),
         default_loan_period_days = COALESCE($44, default_loan_period_days),
         max_reservations_per_member = COALESCE($45, max_reservations_per_member),
         member_self_registration_enabled = COALESCE($46, member_self_registration_enabled),
         member_auto_approval_enabled = COALESCE($47, member_auto_approval_enabled),
         member_id_prefix = COALESCE($48, member_id_prefix),
         primary_color = COALESCE($49, primary_color),
         logo_url = COALESCE($50, logo_url),
         ui_density = COALESCE($51, ui_density),
         updated_at = CURRENT_TIMESTAMP
       WHERE tenant_id = $52
       RETURNING tenant_id AS "tenantId", library_name AS "libraryName", code, description,
                 email, phone, website, address, city, state, country, timezone, currency,
                 date_format AS "dateFormat", time_format AS "timeFormat",
                 opening_time AS "openingTime", closing_time AS "closingTime",
                 fine_grace_period_days AS "fineGracePeriodDays", max_renewals AS "maxRenewals",
                 barcode_prefix AS "barcodePrefix", auto_generate_barcode AS "autoGenerateBarcode",
                 holidays, email_notifications_enabled AS "emailNotificationsEnabled",
                 sms_notifications_enabled AS "smsNotificationsEnabled",
                 whatsapp_notifications_enabled AS "whatsappNotificationsEnabled",
                 ai_enabled AS "aiEnabled", drm_enabled AS "drmEnabled",
                 max_concurrent_sessions AS "maxConcurrentSessions",
                 heartbeat_timeout_minutes AS "heartbeatTimeoutMinutes",
                 max_digital_borrow_days AS "maxDigitalBorrowDays",
                 watermark_enabled AS "watermarkEnabled",
                 restrict_clipboard AS "restrictClipboard",
                 offline_lease_enabled AS "offlineLeaseEnabled",
                 fiscal_year_start AS "fiscalYearStart",
                 po_approval_threshold AS "poApprovalThreshold",
                 default_tax_rate AS "defaultTaxRate",
                 strict_budget_lock AS "strictBudgetLock",
                 auto_encumber_funds AS "autoEncumberFunds",
                 default_payment_terms AS "defaultPaymentTerms",
                 ai_auto_catalog AS "aiAutoCatalog",
                 ai_overdue_risk_scoring AS "aiOverdueRiskScoring",
                 ai_recommendations AS "aiRecommendations",
                 ai_semantic_search AS "aiSemanticSearch",
                 ai_insight_cadence AS "aiInsightCadence",
                 max_books_per_member AS "maxBooksPerMember",
                 default_loan_period_days AS "defaultLoanPeriodDays",
                 max_reservations_per_member AS "maxReservationsPerMember",
                 member_self_registration_enabled AS "memberSelfRegistrationEnabled",
                 member_auto_approval_enabled AS "memberAutoApprovalEnabled",
                 member_id_prefix AS "memberIdPrefix",
                 primary_color AS "primaryColor",
                 logo_url AS "logoUrl",
                 ui_density AS "uiDensity"`,
      [
        d.libraryName ?? null, d.code ?? null, d.description ?? null,
        d.email ?? null, d.phone ?? null, d.website ?? null, d.address ?? null,
        d.city ?? null, d.state ?? null, d.country ?? null, d.timezone ?? null,
        d.currency ?? null, d.dateFormat ?? null, d.timeFormat ?? null,
        d.openingTime ?? null, d.closingTime ?? null, d.fineGracePeriodDays ?? null,
        d.maxRenewals ?? null, d.barcodePrefix ?? null, d.autoGenerateBarcode ?? null,
        d.emailNotificationsEnabled ?? null, d.smsNotificationsEnabled ?? null,
        d.whatsappNotificationsEnabled ?? null, d.aiEnabled ?? null, d.drmEnabled ?? null,
        d.maxConcurrentSessions ?? null, d.heartbeatTimeoutMinutes ?? null,
        d.maxDigitalBorrowDays ?? null, d.watermarkEnabled ?? null,
        d.restrictClipboard ?? null, d.offlineLeaseEnabled ?? null,
        d.fiscalYearStart ?? null, d.poApprovalThreshold ?? null,
        d.defaultTaxRate ?? null, d.strictBudgetLock ?? null,
        d.autoEncumberFunds ?? null, d.defaultPaymentTerms ?? null,
        d.aiAutoCatalog ?? null, d.aiOverdueRiskScoring ?? null,
        d.aiRecommendations ?? null, d.aiSemanticSearch ?? null,
        d.aiInsightCadence ?? null, d.maxBooksPerMember ?? null,
        d.defaultLoanPeriodDays ?? null, d.maxReservationsPerMember ?? null,
        d.memberSelfRegistrationEnabled ?? null, d.memberAutoApprovalEnabled ?? null,
        d.memberIdPrefix ?? null, d.primaryColor ?? null,
        d.logoUrl ?? null, d.uiDensity ?? null,
        tenantId
      ]
    );
    return this._formatSettings(result.rows[0]);
  }

  async getIntegrationStatuses(tenantId) {
    const sRes = await pool.query('SELECT * FROM tenant_settings WHERE tenant_id = $1', [tenantId]);
    return sRes.rows[0] || {};
  }

  async addHoliday(tenantId, holidayData) {
    const result = await pool.query(
      `UPDATE tenant_settings SET holidays = holidays || $1::jsonb, updated_at = CURRENT_TIMESTAMP WHERE tenant_id = $2 RETURNING holidays`,
      [JSON.stringify([holidayData]), tenantId]
    );
    return result.rows[0];
  }

  async removeHoliday(tenantId, date) {
    const result = await pool.query(
      `UPDATE tenant_settings SET holidays = (SELECT COALESCE(jsonb_agg(h), '[]'::jsonb) FROM jsonb_array_elements(holidays) h WHERE h->>'date' != $1), updated_at = CURRENT_TIMESTAMP WHERE tenant_id = $2 RETURNING holidays`,
      [date, tenantId]
    );
    return result.rows[0];
  }

  async listMembershipPlans(tenantId) {
    const result = await pool.query(
      `SELECT id, name, max_books_allowed AS "maxBooksAllowed", max_borrow_days AS "maxBorrowDays", fine_per_day AS "finePerDay", monthly_fee AS "monthlyFee", created_at AS "createdAt" FROM membership_plans WHERE tenant_id = $1 ORDER BY created_at ASC`,
      [tenantId]
    );
    return result.rows.map(r => ({ ...r, finePerDay: parseFloat(r.finePerDay), monthlyFee: parseFloat(r.monthlyFee) }));
  }

  async createMembershipPlan(tenantId, d) {
    const result = await pool.query(
      `INSERT INTO membership_plans (tenant_id, name, max_books_allowed, max_borrow_days, fine_per_day, monthly_fee)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, max_books_allowed AS "maxBooksAllowed", max_borrow_days AS "maxBorrowDays", fine_per_day AS "finePerDay", monthly_fee AS "monthlyFee"`,
      [tenantId, d.name, d.maxBooksAllowed, d.maxBorrowDays, d.finePerDay, d.monthlyFee]
    );
    return {
      ...result.rows[0],
      finePerDay: parseFloat(result.rows[0].finePerDay),
      monthlyFee: parseFloat(result.rows[0].monthlyFee)
    };
  }

  async getMembershipPlanById(tenantId, id) {
    const result = await pool.query('SELECT * FROM membership_plans WHERE id = $1 AND tenant_id = $2', [id, tenantId]);
    return result.rows[0] || null;
  }

  async updateMembershipPlan(tenantId, id, { name, maxBooksAllowed, maxBorrowDays, finePerDay, monthlyFee }) {
    const result = await pool.query(
      `UPDATE membership_plans
       SET name = COALESCE($1, name),
           max_books_allowed = COALESCE($2, max_books_allowed),
           max_borrow_days = COALESCE($3, max_borrow_days),
           fine_per_day = COALESCE($4, fine_per_day),
           monthly_fee = COALESCE($5, monthly_fee)
       WHERE id = $6 AND tenant_id = $7
       RETURNING id, name, max_books_allowed AS "maxBooksAllowed", max_borrow_days AS "maxBorrowDays", fine_per_day AS "finePerDay", monthly_fee AS "monthlyFee"`,
      [
        name !== undefined ? name : null,
        maxBooksAllowed !== undefined ? maxBooksAllowed : null,
        maxBorrowDays !== undefined ? maxBorrowDays : null,
        finePerDay !== undefined ? finePerDay : null,
        monthlyFee !== undefined ? monthlyFee : null,
        id,
        tenantId
      ]
    );
    if (result.rows.length === 0) return null;
    return {
      ...result.rows[0],
      finePerDay: parseFloat(result.rows[0].finePerDay),
      monthlyFee: parseFloat(result.rows[0].monthlyFee)
    };
  }

  async countPlanMembers(tenantId, planId) {
    const usageCheck = await pool.query(
      `SELECT COUNT(*) AS count FROM users WHERE membership_plan_id = $1 AND tenant_id = $2 AND is_active = true`,
      [planId, tenantId]
    );
    return parseInt(usageCheck.rows[0].count, 10) || 0;
  }

  async deleteMembershipPlan(tenantId, id) {
    await pool.query('DELETE FROM membership_plans WHERE id = $1 AND tenant_id = $2', [id, tenantId]);
  }

  async getBackupData(tenantId) {
    const [booksRes, membersRes, circRes, auditRes] = await Promise.all([
      pool.query('SELECT id, title, author, isbn, category FROM books WHERE tenant_id = $1', [tenantId]),
      pool.query('SELECT id, full_name, email, role FROM users WHERE tenant_id = $1', [tenantId]),
      pool.query('SELECT id, issued_at, due_date, status FROM circulation_records WHERE tenant_id = $1 LIMIT 50', [tenantId]),
      pool.query('SELECT id, action, resource_type, timestamp FROM audit_logs WHERE tenant_id = $1 ORDER BY timestamp DESC LIMIT 50', [tenantId])
    ]);
    return {
      books: booksRes.rows,
      users: membersRes.rows,
      circulation: circRes.rows,
      auditLogs: auditRes.rows
    };
  }
}

module.exports = new SettingsRepository();
