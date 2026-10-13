const pool = require('../../db/pool');

/**
 * Auth Repository
 * Single Responsibility: Database queries and transactions for authentication.
 */
class AuthRepository {
  async findUsersForLogin(email, tenantId = null, subdomain = null) {
    let query = `
      SELECT u.id, u.tenant_id, u.branch_id, u.email, u.password_hash, u.full_name, u.role, u.is_active, u.account_status,
             br.name AS branch_name, br.code AS branch_code,
             t.subscription_tier, t.name AS tenant_name, t.subdomain
       FROM users u
       LEFT JOIN tenants t ON t.id = u.tenant_id
       LEFT JOIN branches br ON br.id = u.branch_id
       WHERE LOWER(u.email) = LOWER($1) AND (u.tenant_id IS NULL OR t.is_active = true)
    `;
    const params = [email.trim()];
    let pCount = 1;

    if (tenantId) {
      pCount++;
      query += ` AND u.tenant_id = $${pCount}`;
      params.push(tenantId);
    } else if (subdomain) {
      pCount++;
      query += ` AND (t.subdomain = $${pCount} OR t.name ILIKE $${pCount})`;
      params.push(subdomain.toLowerCase().trim());
    }

    query += `
      ORDER BY 
        CASE u.role
          WHEN 'super_admin' THEN 1
          WHEN 'tenant_admin' THEN 2
          WHEN 'librarian' THEN 3
          WHEN 'assistant_librarian' THEN 4
          WHEN 'member' THEN 5
          WHEN 'guest' THEN 6
          ELSE 7
        END,
        u.is_active DESC,
        u.created_at DESC
    `;

    const result = await pool.query(query, params);
    return result.rows;
  }

  async findUserForLogin(email) {
    const users = await this.findUsersForLogin(email);
    return users[0] || null;
  }

  async createTenantWithBranchAndAdmin({ orgName, cleanSubdomain, tier, maxBranches, adminName, adminEmail, passwordHash }) {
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
        `INSERT INTO branches (tenant_id, name, code, address)
         VALUES ($1, 'Main Branch', 'MAIN', 'Main library branch')
         RETURNING id, name, code`,
        [tenant.id]
      );

      const userResult = await client.query(
        `INSERT INTO users (tenant_id, branch_id, email, password_hash, full_name, role)
         VALUES ($1, $2, $3, $4, $5, 'tenant_admin')
         RETURNING id, tenant_id, branch_id, email, full_name, role`,
        [tenant.id, branchResult.rows[0].id, adminEmail, passwordHash, adminName]
      );
      const dbUser = userResult.rows[0];

      await client.query('COMMIT');
      return { tenant, dbUser };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async findValidRefreshToken(tokenHash, userId, tenantId) {
    const result = await pool.query(
      `SELECT rt.id
       FROM refresh_tokens rt
       JOIN users u ON u.id = rt.user_id
       WHERE rt.token_hash = $1
         AND rt.user_id = $2
         AND rt.tenant_id IS NOT DISTINCT FROM $3
         AND rt.revoked_at IS NULL
         AND rt.replaced_by IS NULL
         AND rt.expires_at > CURRENT_TIMESTAMP`,
      [tokenHash, userId, tenantId || null]
    );
    return result.rows[0] || null;
  }

  async findActiveUserById(userId) {
    const result = await pool.query(
      `SELECT u.id, u.tenant_id, u.branch_id, u.email, u.password_hash, u.full_name, u.role,
              br.name AS branch_name, br.code AS branch_code,
              t.subscription_tier, t.name AS tenant_name, t.subdomain
       FROM users u
       LEFT JOIN tenants t ON t.id = u.tenant_id
       LEFT JOIN branches br ON br.id = u.branch_id
       WHERE u.id = $1 AND u.is_active = true AND (u.tenant_id IS NULL OR t.is_active = true)`,
      [userId]
    );
    return result.rows[0] || null;
  }

  async resolveTenantId(tenantId, subdomain) {
    if (tenantId) return tenantId;
    if (subdomain) {
      const tenantRes = await pool.query(
        `SELECT id FROM tenants WHERE (subdomain = $1 OR name ILIKE $1) AND is_active = true LIMIT 1`,
        [subdomain.toLowerCase().trim()]
      );
      if (tenantRes.rows.length) {
        return tenantRes.rows[0].id;
      }
    }
    const fallbackTenant = await pool.query(
      `SELECT id FROM tenants WHERE is_active = true ORDER BY created_at ASC LIMIT 1`
    );
    return fallbackTenant.rows[0]?.id || null;
  }

  async findActiveUsersForForgotPassword(email, tenantId = null, subdomain = null) {
    let query = `
      SELECT u.id, u.tenant_id, u.branch_id, u.email, u.full_name, u.role, u.is_active,
             t.name AS tenant_name, t.subdomain
      FROM users u
      LEFT JOIN tenants t ON t.id = u.tenant_id
      WHERE LOWER(u.email) = LOWER($1) AND u.is_active = true AND (u.tenant_id IS NULL OR t.is_active = true)
    `;
    const params = [email.trim()];
    let pCount = 1;

    if (tenantId) {
      pCount++;
      query += ` AND u.tenant_id = $${pCount}`;
      params.push(tenantId);
    } else if (subdomain) {
      pCount++;
      query += ` AND (t.subdomain = $${pCount} OR t.name ILIKE $${pCount})`;
      params.push(subdomain.toLowerCase().trim());
    }

    query += `
      ORDER BY 
        CASE u.role
          WHEN 'super_admin' THEN 1
          WHEN 'tenant_admin' THEN 2
          WHEN 'librarian' THEN 3
          WHEN 'assistant_librarian' THEN 4
          WHEN 'member' THEN 5
          WHEN 'guest' THEN 6
          ELSE 7
        END,
        u.created_at DESC
    `;

    const result = await pool.query(query, params);
    return result.rows;
  }

  async findActiveUserByEmail(email) {
    const users = await this.findActiveUsersForForgotPassword(email);
    return users[0] || null;
  }

  async createPasswordResetToken(userId, tokenHash, expiresAt) {
    await pool.query(
      `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [userId, tokenHash, expiresAt]
    );
  }

  async findValidPasswordResetToken(tokenHash) {
    const result = await pool.query(
      `SELECT prt.id, prt.user_id, prt.expires_at, prt.used_at, u.tenant_id, u.email
       FROM password_reset_tokens prt
       JOIN users u ON u.id = prt.user_id
       WHERE prt.token_hash = $1
         AND prt.used_at IS NULL
         AND prt.expires_at > CURRENT_TIMESTAMP`,
      [tokenHash]
    );
    return result.rows[0] || null;
  }

  async resetPasswordTx({ userId, passwordHash, tokenId }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      await client.query(
        `UPDATE users SET password_hash = $1 WHERE id = $2`,
        [passwordHash, userId]
      );

      await client.query(
        `UPDATE password_reset_tokens SET used_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [tokenId]
      );

      await client.query(
        `UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE user_id = $1 AND revoked_at IS NULL`,
        [userId]
      );

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async findUserById(userId) {
    const result = await pool.query(
      `SELECT u.id, u.tenant_id, u.branch_id, u.email, u.full_name, u.role, u.is_active, u.account_status,
              br.name AS branch_name, br.code AS branch_code,
              t.subscription_tier, t.name AS tenant_name, t.subdomain
       FROM users u
       LEFT JOIN tenants t ON t.id = u.tenant_id
       LEFT JOIN branches br ON br.id = u.branch_id
       WHERE u.id = $1`,
      [userId]
    );
    return result.rows[0] || null;
  }
}

module.exports = new AuthRepository();
