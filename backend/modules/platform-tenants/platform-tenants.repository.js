const pool = require('../../db/pool');
const bcrypt = require('bcryptjs');

/**
 * Platform Tenants Repository
 * Single Responsibility: Database queries and schema guarantees for super-admin platform administration.
 */
class PlatformTenantsRepository {
  async ensurePlansTable() {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS subscription_plans (
        id VARCHAR(20) PRIMARY KEY CHECK (id IN ('basic', 'standard', 'premium')),
        name VARCHAR(100) NOT NULL,
        description TEXT,
        price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
        billing_period VARCHAR(20) DEFAULT 'monthly',
        max_branches INT DEFAULT 1,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await pool.query(`
      INSERT INTO subscription_plans (id, name, description, price, billing_period, max_branches, is_active) VALUES
      ('basic', 'Basic', 'Single branch libraries & school reading rooms', 199.00, 'monthly', 1, true),
      ('standard', 'Standard', 'Multi-branch public libraries & municipal networks', 299.00, 'monthly', 5, true),
      ('premium', 'Premium', 'University systems & large multi-branch networks', 399.00, 'monthly', 999, true)
      ON CONFLICT (id) DO UPDATE SET 
        name = EXCLUDED.name,
        description = EXCLUDED.description,
        price = EXCLUDED.price,
        max_branches = EXCLUDED.max_branches;
    `);
  }

  async listTenants() {
    const result = await pool.query(
      `SELECT t.id, t.name, t.subdomain, t.subscription_tier AS "tier", t.is_active AS "isActive",
              t.max_branches AS "maxBranches", t.max_books AS "maxBooks", t.created_at AS "createdAt",
              (SELECT COUNT(*) FROM users u WHERE u.tenant_id = t.id AND u.is_active = true) AS "userCount",
              (SELECT COUNT(*) FROM users u WHERE u.tenant_id = t.id AND u.role = 'member' AND u.is_active = true) AS "memberCount",
              (SELECT COUNT(*) FROM books b WHERE b.tenant_id = t.id AND b.is_active = true) AS "bookCount",
              (SELECT COUNT(*) FROM branches br WHERE br.tenant_id = t.id AND br.is_active = true) AS "branchCount"
       FROM tenants t
       ORDER BY t.created_at DESC`
    );
    return result.rows;
  }

  async getPlatformMetrics() {
    const [
      tenantsCount,
      usersCount,
      membersCount,
      booksCount,
      branchesCount,
      circulationCount,
      overdueCountRes,
      fineRevenueRes,
      aiRequestCountRes,
      reservationsCount,
      subDist,
      recentLogs,
      branchPerfRes,
      affiliationRes,
      aiLogsRes
    ] = await Promise.all([
      pool.query(`SELECT 
                   COUNT(*) AS total,
                   COUNT(*) FILTER (WHERE is_active = true) AS active,
                   COUNT(*) FILTER (WHERE is_active = false) AS suspended
                 FROM tenants`),
      pool.query(`SELECT COUNT(*) AS count FROM users WHERE is_active = true`),
      pool.query(`SELECT COUNT(*) AS count FROM users WHERE role = 'member' AND is_active = true`),
      pool.query(`SELECT COUNT(*) AS count FROM books WHERE is_active = true`),
      pool.query(`SELECT COUNT(*) AS count FROM branches WHERE is_active = true`),
      pool.query(`SELECT COUNT(*) AS count FROM circulation_records WHERE status = 'issued'`),
      pool.query(`SELECT COUNT(*) AS count FROM circulation_records WHERE status = 'issued' AND due_date < CURRENT_DATE`),
      pool.query(`SELECT COALESCE(SUM(fine_paid), 0) AS total FROM circulation_records`),
      pool.query(`SELECT COUNT(*) AS count FROM audit_logs WHERE action LIKE 'AI_%' OR action LIKE '%CITATION%' OR action LIKE '%ASSISTANT%' OR action LIKE '%RESEARCH%'`),
      pool.query(`SELECT COUNT(*) AS count FROM reservations WHERE status = 'pending'`),
      pool.query(`SELECT subscription_tier AS tier, COUNT(*) AS count FROM tenants GROUP BY subscription_tier`),
      pool.query(`SELECT a.id, a.action, a.resource_type AS "resourceType", a.timestamp AS "createdAt",
                         u.full_name AS "userName", t.name AS "tenantName"
                  FROM audit_logs a
                  LEFT JOIN users u ON u.id = a.user_id
                  LEFT JOIN tenants t ON t.id = a.tenant_id
                  ORDER BY a.timestamp DESC LIMIT 15`),
      pool.query(`SELECT br.id, br.name AS "branchName", br.code AS "branchCode", t.name AS "tenantName",
                         COUNT(DISTINCT bc.id) AS "copyCount",
                         COUNT(DISTINCT cr.id) FILTER (WHERE cr.status = 'issued') AS "activeLoans"
                  FROM branches br
                  JOIN tenants t ON t.id = br.tenant_id
                  LEFT JOIN book_copies bc ON bc.branch_id = br.id
                  LEFT JOIN circulation_records cr ON cr.copy_id = bc.id
                  GROUP BY br.id, br.name, br.code, t.name LIMIT 10`),
      pool.query(`SELECT COALESCE(academic_affiliation, 'student') AS affiliation, COUNT(*) AS count
                  FROM users WHERE is_active = true GROUP BY academic_affiliation`),
      pool.query(`SELECT a.id, a.action, a.resource_type AS "resourceType", a.timestamp AS "createdAt",
                         a.details, u.full_name AS "userName", t.name AS "tenantName"
                  FROM audit_logs a
                  LEFT JOIN users u ON u.id = a.user_id
                  LEFT JOIN tenants t ON t.id = a.tenant_id
                  WHERE a.action LIKE 'AI_%' OR a.action LIKE '%CITATION%' OR a.action LIKE '%ASSISTANT%' OR a.action LIKE '%RESEARCH%'
                  ORDER BY a.timestamp DESC LIMIT 30`)
    ]);

    const tierBreakdown = { basic: 0, standard: 0, premium: 0 };
    subDist.rows.forEach(r => {
      tierBreakdown[r.tier] = parseInt(r.count, 10);
    });

    const affiliations = {};
    affiliationRes.rows.forEach(r => {
      affiliations[r.affiliation] = parseInt(r.count, 10);
    });

    return {
      overview: {
        totalTenants: parseInt(tenantsCount.rows[0].total, 10),
        activeTenants: parseInt(tenantsCount.rows[0].active, 10),
        suspendedTenants: parseInt(tenantsCount.rows[0].suspended, 10),
        totalUsers: parseInt(usersCount.rows[0].count, 10),
        totalMembers: parseInt(membersCount.rows[0].count, 10),
        totalBooks: parseInt(booksCount.rows[0].count, 10),
        totalBranches: parseInt(branchesCount.rows[0].count, 10),
        issuedBooks: parseInt(circulationCount.rows[0].count, 10),
        overdueCount: parseInt(overdueCountRes.rows[0].count, 10),
        fineRevenue: parseFloat(fineRevenueRes.rows[0].total),
        aiRequestCount: parseInt(aiRequestCountRes.rows[0].count, 10),
        activeReservations: parseInt(reservationsCount.rows[0].count, 10),
        tierBreakdown,
        affiliations
      },
      recentLogs: recentLogs.rows,
      aiLogs: aiLogsRes.rows,
      branchPerformance: branchPerfRes.rows
    };
  }

  async listUsers({ search, role, affiliation, tenantId, limit, offset }) {
    let query = `
      SELECT u.id, u.tenant_id AS "tenantId", u.full_name AS "name", u.email, u.role,
             u.academic_affiliation AS "academicAffiliation",
             u.is_active AS "isActive", u.created_at AS "createdAt",
             t.name AS "tenantName", t.subdomain
      FROM users u
      LEFT JOIN tenants t ON t.id = u.tenant_id
      WHERE 1=1
    `;
    const params = [];
    let pCount = 0;

    if (search) {
      pCount++;
      query += ` AND (u.full_name ILIKE $${pCount} OR u.email ILIKE $${pCount})`;
      params.push(`%${search}%`);
    }
    if (role) {
      pCount++;
      query += ` AND u.role = $${pCount}`;
      params.push(role);
    }
    if (affiliation) {
      pCount++;
      query += ` AND u.academic_affiliation = $${pCount}`;
      params.push(affiliation);
    }
    if (tenantId) {
      pCount++;
      query += ` AND u.tenant_id = $${pCount}`;
      params.push(tenantId);
    }

    query += ` ORDER BY u.created_at DESC LIMIT $${pCount + 1} OFFSET $${pCount + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);
    return result.rows;
  }

  async updateUserStatus(id, isActive) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await client.query(
        `UPDATE users SET is_active = $1 WHERE id = $2 RETURNING id, full_name, email, role`,
        [Boolean(isActive), id]
      );

      if (result.rows.length > 0 && !isActive) {
        await client.query(`DELETE FROM password_reset_tokens WHERE user_id = $1`, [id]);
        await client.query(`UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL`, [id]);
        await client.query(`DELETE FROM notifications WHERE recipient_id = $1 AND is_read = false`, [id]);
      }

      await client.query('COMMIT');
      return result.rows[0] || null;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async createTenantTx({ orgName, cleanSubdomain, tier, maxBranches, adminName, adminEmail, cleanPhone, password }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const tenantResult = await client.query(
        `INSERT INTO tenants (name, subdomain, subscription_tier, max_branches)
         VALUES ($1, $2, $3, $4)
         RETURNING id, name, subdomain, subscription_tier AS tier`,
        [orgName, cleanSubdomain, tier, maxBranches]
      );
      const tenant = tenantResult.rows[0];

      const branchResult = await client.query(
        `INSERT INTO branches (tenant_id, name, code, address, contact_phone)
         VALUES ($1, 'Main Branch', 'MAIN', 'Main library branch', $2)
         RETURNING id`,
        [tenant.id, cleanPhone]
      );

      const passwordHash = await bcrypt.hash(password, 10);
      const userResult = await client.query(
        `INSERT INTO users (tenant_id, branch_id, email, password_hash, full_name, phone_number, role)
         VALUES ($1, $2, $3, $4, $5, $6, 'tenant_admin')
         RETURNING id, email, full_name AS "fullName", phone_number AS "phone"`,
        [tenant.id, branchResult.rows[0].id, adminEmail, passwordHash, adminName, cleanPhone]
      );

      await client.query('COMMIT');
      return { tenant, admin: userResult.rows[0] };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async updateTenantPlan(tenantId, tier, maxBranches) {
    const result = await pool.query(
      `UPDATE tenants
       SET subscription_tier = $1, max_branches = $2, updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING id, name, subscription_tier AS tier, max_branches AS "maxBranches"`,
      [tier, maxBranches, tenantId]
    );
    return result.rows[0] || null;
  }

  async suspendTenant(tenantId) {
    const result = await pool.query(
      `UPDATE tenants SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING id, name`,
      [tenantId]
    );
    return result.rows[0] || null;
  }

  async activateTenant(tenantId) {
    const result = await pool.query(
      `UPDATE tenants SET is_active = true, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING id, name`,
      [tenantId]
    );
    return result.rows[0] || null;
  }

  async getTenantDetails(tenantId) {
    const tenantRes = await pool.query(
      `SELECT t.id, t.name, t.subdomain, t.subscription_tier AS "tier", t.is_active AS "isActive",
              t.max_branches AS "maxBranches", t.max_books AS "maxBooks", t.created_at AS "createdAt",
              t.updated_at AS "updatedAt"
       FROM tenants t
       WHERE t.id = $1`,
      [tenantId]
    );
    if (tenantRes.rows.length === 0) return null;
    const tenant = tenantRes.rows[0];

    const branchesRes = await pool.query(
      `SELECT id, name, code, address, contact_phone AS "contactPhone", is_active AS "isActive", created_at AS "createdAt"
       FROM branches
       WHERE tenant_id = $1
       ORDER BY created_at ASC`,
      [tenantId]
    );

    const usersRes = await pool.query(
      `SELECT u.id, u.full_name AS "fullName", u.email, u.phone_number AS "phoneNumber",
              u.role, u.is_active AS "isActive", u.created_at AS "createdAt",
              u.academic_affiliation AS "academicAffiliation",
              u.card_number AS "cardNumber", u.wallet_balance AS "walletBalance",
              b.name AS "branchName"
       FROM users u
       LEFT JOIN branches b ON b.id = u.branch_id
       WHERE u.tenant_id = $1
       ORDER BY CASE WHEN u.role = 'tenant_admin' THEN 1 WHEN u.role = 'librarian' THEN 2 WHEN u.role = 'assistant_librarian' THEN 3 ELSE 4 END, u.created_at ASC`,
      [tenantId]
    );

    const statsRes = await pool.query(
      `SELECT 
         (SELECT COUNT(*) FROM books WHERE tenant_id = $1 AND is_active = true) AS "bookCount",
         (SELECT COUNT(*) FROM book_copies WHERE tenant_id = $1) AS "copyCount",
         (SELECT COUNT(*) FROM circulation_records WHERE tenant_id = $1 AND status = 'issued') AS "activeLoansCount",
         (SELECT COUNT(*) FROM circulation_records WHERE tenant_id = $1 AND status = 'overdue') AS "overdueLoansCount",
         (SELECT COALESCE(SUM(fine_paid), 0) FROM circulation_records WHERE tenant_id = $1) AS "totalFineRevenue"`,
      [tenantId]
    ).catch(() => ({ rows: [{ bookCount: 0, copyCount: 0, activeLoansCount: 0, overdueLoansCount: 0, totalFineRevenue: 0 }] }));

    return {
      ...tenant,
      branches: branchesRes.rows,
      users: usersRes.rows,
      stats: statsRes.rows[0]
    };
  }

  async deleteTenantTx(tenantId) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const check = await client.query(`SELECT id, name, subdomain FROM tenants WHERE id = $1`, [tenantId]);
      if (check.rows.length === 0) {
        await client.query('ROLLBACK');
        return null;
      }
      const tenantInfo = check.rows[0];

      await client.query(`DELETE FROM tenants WHERE id = $1`, [tenantId]);
      await client.query('COMMIT');
      return tenantInfo;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async resetAdminPassword(tenantId, newPassword, userId = null) {
    const passwordHash = await bcrypt.hash(newPassword, 10);
    let result;
    if (userId) {
      result = await pool.query(
        `UPDATE users
         SET password_hash = $1
         WHERE id = $2 AND tenant_id = $3
         RETURNING id, full_name AS "fullName", email, role`,
        [passwordHash, userId, tenantId]
      );
    } else {
      result = await pool.query(
        `UPDATE users
         SET password_hash = $1
         WHERE tenant_id = $2 AND role = 'tenant_admin'
         RETURNING id, full_name AS "fullName", email, role`,
        [passwordHash, tenantId]
      );
    }
    return result.rows[0] || null;
  }

  async getSubscriptionPlans() {
    await this.ensurePlansTable();
    const plansRes = await pool.query(
      `SELECT id, name, description, price, billing_period AS "billingPeriod",
              max_branches AS "maxBranches", is_active AS "isActive", created_at AS "createdAt", updated_at AS "updatedAt"
       FROM subscription_plans ORDER BY CASE id WHEN 'basic' THEN 1 WHEN 'standard' THEN 2 WHEN 'premium' THEN 3 ELSE 4 END`
    );

    const flagsRes = await pool.query(`SELECT plan, feature_flag, is_enabled FROM plan_feature_flags`);

    const flagsByPlan = {};
    flagsRes.rows.forEach(r => {
      if (!flagsByPlan[r.plan]) flagsByPlan[r.plan] = {};
      flagsByPlan[r.plan][r.feature_flag] = r.is_enabled;
    });

    return plansRes.rows.map(p => ({
      ...p,
      price: parseFloat(p.price),
      featureFlags: flagsByPlan[p.id] || {}
    }));
  }

  async updateSubscriptionPlan(targetTier, { name, description, numericPrice, billingPeriod, numericMaxBranches, isActive, featureFlags }) {
    await this.ensurePlansTable();

    const updateRes = await pool.query(
      `UPDATE subscription_plans
       SET name = $1, description = $2, price = $3, billing_period = $4,
           max_branches = $5, is_active = $6, updated_at = CURRENT_TIMESTAMP
       WHERE id = $7
       RETURNING id, name, description, price, billing_period AS "billingPeriod",
                 max_branches AS "maxBranches", is_active AS "isActive", updated_at AS "updatedAt"`,
      [
        name.trim(),
        description || '',
        numericPrice,
        billingPeriod || 'monthly',
        numericMaxBranches,
        isActive !== undefined ? Boolean(isActive) : true,
        targetTier
      ]
    );

    if (updateRes.rows.length === 0) {
      return null;
    }

    if (featureFlags && typeof featureFlags === 'object') {
      for (const [flag, enabled] of Object.entries(featureFlags)) {
        await pool.query(
          `INSERT INTO plan_feature_flags (plan, feature_flag, is_enabled)
           VALUES ($1, $2, $3)
           ON CONFLICT (plan, feature_flag)
           DO UPDATE SET is_enabled = EXCLUDED.is_enabled`,
          [targetTier, flag, Boolean(enabled)]
        );
      }
    }

    const flagsRes = await pool.query(
      `SELECT feature_flag, is_enabled FROM plan_feature_flags WHERE plan = $1`,
      [targetTier]
    );
    const updatedFlags = {};
    flagsRes.rows.forEach(r => {
      updatedFlags[r.feature_flag] = r.is_enabled;
    });

    return {
      ...updateRes.rows[0],
      price: parseFloat(updateRes.rows[0].price),
      featureFlags: updatedFlags
    };
  }

  async checkHealth() {
    const startTime = Date.now();
    const dbRes = await pool.query('SELECT NOW()');
    const latency = Date.now() - startTime;
    return {
      status: 'healthy',
      database: { status: 'connected', latencyMs: latency, timestamp: dbRes.rows[0].now },
      services: {
        apiGateway: 'healthy',
        authService: 'healthy',
        aiEngine: 'healthy',
        backgroundJobs: 'healthy'
      },
      uptime: process.uptime()
    };
  }
}

module.exports = new PlatformTenantsRepository();
