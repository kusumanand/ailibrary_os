const pool = require('../../db/pool');

/**
 * Tenant Repository
 * Single Responsibility: Database queries and updates for tenant profile, settings, rules, and export data.
 */
class TenantRepository {
  async updateSubscriptionTier(tenantId, normalizedTier, maxBranches) {
    const result = await pool.query(
      `UPDATE tenants SET subscription_tier = $1, max_branches = $2 WHERE id = $3
       RETURNING id, name, subdomain, subscription_tier AS tier`,
      [normalizedTier, maxBranches, tenantId]
    );
    return result.rows[0] || null;
  }

  async getExportData(tenantId) {
    const tenantRes = await pool.query('SELECT id, name, subdomain, subscription_tier, created_at FROM tenants WHERE id = $1', [tenantId]);
    const membersRes = await pool.query('SELECT id, full_name, email, role, created_at FROM users WHERE tenant_id = $1', [tenantId]);
    const booksRes = await pool.query('SELECT id, title, author, category, isbn FROM books WHERE tenant_id = $1', [tenantId]);

    return {
      tenant: tenantRes.rows[0],
      users: membersRes.rows,
      books: booksRes.rows
    };
  }

  async getTenantSettings(tenantId) {
    const result = await pool.query(
      `SELECT tenant_id AS "tenantId", library_name AS "libraryName", code, description,
              email, phone, website, address, city, state, country, timezone, currency,
              date_format AS "dateFormat", time_format AS "timeFormat",
              opening_time AS "openingTime", closing_time AS "closingTime",
              fine_grace_period_days AS "fineGracePeriodDays", max_renewals AS "maxRenewals",
              barcode_prefix AS "barcodePrefix", auto_generate_barcode AS "autoGenerateBarcode",
              email_notifications_enabled AS "emailNotificationsEnabled",
              sms_notifications_enabled AS "smsNotificationsEnabled",
              ai_enabled AS "aiEnabled", drm_enabled AS "drmEnabled"
       FROM tenant_settings WHERE tenant_id = $1`,
      [tenantId]
    );
    return result.rows[0] || {};
  }

  async updateTenantSettings(tenantId, updates) {
    const result = await pool.query(
      `UPDATE tenant_settings
       SET library_name = COALESCE($1, library_name),
           email = COALESCE($2, email),
           phone = COALESCE($3, phone),
           website = COALESCE($4, website),
           address = COALESCE($5, address),
           city = COALESCE($6, city),
           timezone = COALESCE($7, timezone),
           currency = COALESCE($8, currency)
       WHERE tenant_id = $9
       RETURNING *`,
      [updates.libraryName, updates.email, updates.phone, updates.website, updates.address, updates.city, updates.timezone, updates.currency, tenantId]
    );
    return result.rows[0] || {};
  }

  async getTenantProfile(tenantId) {
    const result = await pool.query(
      `SELECT t.id, t.name, t.subdomain, t.subscription_tier AS "tier", t.is_active AS "isActive",
              t.max_branches AS "maxBranches", t.max_books AS "maxBooks", t.created_at AS "createdAt",
              ts.library_name AS "libraryName", ts.email, ts.phone, ts.address, ts.city, ts.country
       FROM tenants t
       LEFT JOIN tenant_settings ts ON ts.tenant_id = t.id
       WHERE t.id = $1`,
      [tenantId]
    );
    return result.rows[0] || null;
  }

  async updateTenantProfile(tenantId, { name, libraryName, email, phone, address }) {
    if (name) {
      await pool.query('UPDATE tenants SET name = $1 WHERE id = $2', [name.trim(), tenantId]);
    }
    const result = await pool.query(
      `UPDATE tenant_settings
       SET library_name = COALESCE($1, library_name),
           email = COALESCE($2, email),
           phone = COALESCE($3, phone),
           address = COALESCE($4, address)
       WHERE tenant_id = $5
       RETURNING *`,
      [libraryName || name, email, phone, address, tenantId]
    );
    return result.rows[0] || {};
  }

  async getCirculationRules(tenantId) {
    const result = await pool.query(
      `SELECT fine_grace_period_days AS "fineGracePeriodDays", max_renewals AS "maxRenewals",
              auto_generate_barcode AS "autoGenerateBarcode", barcode_prefix AS "barcodePrefix"
       FROM tenant_settings WHERE tenant_id = $1`,
      [tenantId]
    );
    return result.rows[0] || { fineGracePeriodDays: 2, maxRenewals: 2 };
  }

  async updateCirculationRules(tenantId, { fineGracePeriodDays, maxRenewals, barcodePrefix, autoGenerateBarcode }) {
    const result = await pool.query(
      `UPDATE tenant_settings
       SET fine_grace_period_days = COALESCE($1, fine_grace_period_days),
           max_renewals = COALESCE($2, max_renewals),
           barcode_prefix = COALESCE($3, barcode_prefix),
           auto_generate_barcode = COALESCE($4, auto_generate_barcode)
       WHERE tenant_id = $5
       RETURNING fine_grace_period_days AS "fineGracePeriodDays", max_renewals AS "maxRenewals", barcode_prefix AS "barcodePrefix"`,
      [
        fineGracePeriodDays !== undefined ? parseInt(fineGracePeriodDays, 10) : null,
        maxRenewals !== undefined ? parseInt(maxRenewals, 10) : null,
        barcodePrefix,
        autoGenerateBarcode,
        tenantId
      ]
    );
    return result.rows[0];
  }

  async getFineRules(tenantId) {
    const [settingRes, plansRes] = await Promise.all([
      pool.query('SELECT fine_grace_period_days AS "gracePeriodDays", currency FROM tenant_settings WHERE tenant_id = $1', [tenantId]),
      pool.query('SELECT id, name, fine_per_day AS "finePerDay" FROM membership_plans WHERE tenant_id = $1', [tenantId])
    ]);
    return {
      gracePeriodDays: settingRes.rows[0]?.gracePeriodDays ?? 2,
      currency: settingRes.rows[0]?.currency || 'INR',
      planRates: plansRes.rows
    };
  }

  async updateFineRules(tenantId, gracePeriodDays) {
    const result = await pool.query(
      `UPDATE tenant_settings SET fine_grace_period_days = COALESCE($1, fine_grace_period_days) WHERE tenant_id = $2 RETURNING fine_grace_period_days AS "gracePeriodDays"`,
      [gracePeriodDays !== undefined ? parseInt(gracePeriodDays, 10) : null, tenantId]
    );
    return result.rows[0];
  }
}

module.exports = new TenantRepository();
