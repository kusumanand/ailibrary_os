const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const pool = require('../db/pool');

async function migrate() {
  console.log('🔄 Running migration: Creating tenant_integrations table if not exists...');
  
  const query = `
    CREATE TABLE IF NOT EXISTS tenant_integrations (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      name VARCHAR(150) NOT NULL,
      type VARCHAR(50) NOT NULL CHECK (type IN ('whatsapp', 'sms', 'email', 'payment', 'ai', 'webhook')),
      provider VARCHAR(50) NOT NULL,
      endpoint_url TEXT,
      config JSONB NOT NULL DEFAULT '{}'::jsonb,
      encrypted_credentials TEXT,
      masked_preview JSONB NOT NULL DEFAULT '{}'::jsonb,
      is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      status VARCHAR(30) NOT NULL DEFAULT 'untested',
      last_tested_at TIMESTAMP WITH TIME ZONE,
      last_test_result JSONB,
      created_by UUID REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_tenant_integrations_tenant ON tenant_integrations(tenant_id);
    CREATE INDEX IF NOT EXISTS idx_tenant_integrations_type ON tenant_integrations(tenant_id, type);
    CREATE INDEX IF NOT EXISTS idx_tenant_integrations_status ON tenant_integrations(tenant_id, is_enabled);
  `;

  try {
    await pool.query(query);
    console.log('✅ tenant_integrations table verified / created successfully.');
  } catch (err) {
    console.error('❌ Migration failed:', err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

migrate();
