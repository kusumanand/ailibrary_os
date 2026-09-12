const pool = require('../../db/pool');

/**
 * Integrations Repository
 * Single Responsibility: Database persistence for custom tenant integrations with multi-tenant isolation.
 */
class IntegrationsRepository {
  /**
   * Formats database row into client-safe representation (masked credentials only)
   */
  _format(row) {
    if (!row) return null;
    return {
      id: row.id,
      tenantId: row.tenant_id,
      name: row.name,
      type: row.type,
      provider: row.provider,
      endpointUrl: row.endpoint_url,
      config: row.config || {},
      maskedPreview: row.masked_preview || {},
      isEnabled: row.is_enabled,
      status: row.status,
      lastTestedAt: row.last_tested_at,
      lastTestResult: row.last_test_result,
      createdBy: row.created_by,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  async listIntegrations(tenantId) {
    const res = await pool.query(
      `SELECT id, tenant_id, name, type, provider, endpoint_url, config,
              masked_preview, is_enabled, status, last_tested_at, last_test_result,
              created_by, created_at, updated_at
       FROM tenant_integrations
       WHERE tenant_id = $1
       ORDER BY created_at DESC`,
      [tenantId]
    );
    return res.rows.map(r => this._format(r));
  }

  async getIntegrationById(tenantId, id) {
    const res = await pool.query(
      `SELECT id, tenant_id, name, type, provider, endpoint_url, config,
              masked_preview, is_enabled, status, last_tested_at, last_test_result,
              created_by, created_at, updated_at
       FROM tenant_integrations
       WHERE tenant_id = $1 AND id = $2`,
      [tenantId, id]
    );
    return this._format(res.rows[0]);
  }

  async getIntegrationWithCredentials(tenantId, id) {
    const res = await pool.query(
      `SELECT * FROM tenant_integrations WHERE tenant_id = $1 AND id = $2`,
      [tenantId, id]
    );
    return res.rows[0] || null;
  }

  async createIntegration(tenantId, userId, { name, type, provider, endpointUrl, config, encryptedCredentials, maskedPreview, isEnabled = true }) {
    const res = await pool.query(
      `INSERT INTO tenant_integrations (
         tenant_id, created_by, name, type, provider, endpoint_url,
         config, encrypted_credentials, masked_preview, is_enabled, status
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'untested')
       RETURNING id, tenant_id, name, type, provider, endpoint_url, config,
                 masked_preview, is_enabled, status, last_tested_at, last_test_result,
                 created_by, created_at, updated_at`,
      [
        tenantId,
        userId,
        name,
        type,
        provider,
        endpointUrl || null,
        JSON.stringify(config || {}),
        encryptedCredentials || null,
        JSON.stringify(maskedPreview || {}),
        Boolean(isEnabled)
      ]
    );
    return this._format(res.rows[0]);
  }

  async updateIntegration(tenantId, id, { name, provider, endpointUrl, config, encryptedCredentials, maskedPreview, isEnabled }) {
    const updates = [];
    const values = [tenantId, id];
    let idx = 3;

    if (name !== undefined) {
      updates.push(`name = $${idx++}`);
      values.push(name);
    }
    if (provider !== undefined) {
      updates.push(`provider = $${idx++}`);
      values.push(provider);
    }
    if (endpointUrl !== undefined) {
      updates.push(`endpoint_url = $${idx++}`);
      values.push(endpointUrl || null);
    }
    if (config !== undefined) {
      updates.push(`config = $${idx++}`);
      values.push(JSON.stringify(config));
    }
    if (encryptedCredentials !== undefined) {
      updates.push(`encrypted_credentials = $${idx++}`);
      values.push(encryptedCredentials);
    }
    if (maskedPreview !== undefined) {
      updates.push(`masked_preview = $${idx++}`);
      values.push(JSON.stringify(maskedPreview));
    }
    if (isEnabled !== undefined) {
      updates.push(`is_enabled = $${idx++}`);
      values.push(Boolean(isEnabled));
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);

    const res = await pool.query(
      `UPDATE tenant_integrations
       SET ${updates.join(', ')}
       WHERE tenant_id = $1 AND id = $2
       RETURNING id, tenant_id, name, type, provider, endpoint_url, config,
                 masked_preview, is_enabled, status, last_tested_at, last_test_result,
                 created_by, created_at, updated_at`,
      values
    );

    return this._format(res.rows[0]);
  }

  async toggleIntegration(tenantId, id, isEnabled) {
    const res = await pool.query(
      `UPDATE tenant_integrations
       SET is_enabled = $1, updated_at = CURRENT_TIMESTAMP
       WHERE tenant_id = $2 AND id = $3
       RETURNING id, tenant_id, name, type, provider, endpoint_url, config,
                 masked_preview, is_enabled, status, last_tested_at, last_test_result,
                 created_by, created_at, updated_at`,
      [Boolean(isEnabled), tenantId, id]
    );
    return this._format(res.rows[0]);
  }

  async updateTestResult(tenantId, id, status, testResult) {
    const res = await pool.query(
      `UPDATE tenant_integrations
       SET status = $1, last_tested_at = CURRENT_TIMESTAMP, last_test_result = $2, updated_at = CURRENT_TIMESTAMP
       WHERE tenant_id = $3 AND id = $4
       RETURNING id, tenant_id, name, type, provider, endpoint_url, config,
                 masked_preview, is_enabled, status, last_tested_at, last_test_result,
                 created_by, created_at, updated_at`,
      [status, JSON.stringify(testResult), tenantId, id]
    );
    return this._format(res.rows[0]);
  }

  async deleteIntegration(tenantId, id) {
    const res = await pool.query(
      `DELETE FROM tenant_integrations WHERE tenant_id = $1 AND id = $2 RETURNING id`,
      [tenantId, id]
    );
    return res.rows.length > 0;
  }
}

module.exports = new IntegrationsRepository();
