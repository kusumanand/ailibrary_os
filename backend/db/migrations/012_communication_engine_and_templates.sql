-- Migration: 012_communication_engine_and_templates.sql
-- Multi-Channel Communication Engine, Templates, and Delivery Logs

-- 1. Add whatsapp_enabled to notification_preferences if not exists
ALTER TABLE notification_preferences ADD COLUMN IF NOT EXISTS whatsapp_enabled BOOLEAN DEFAULT true;

-- 2. Create communication_templates table
CREATE TABLE IF NOT EXISTS communication_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    event_name VARCHAR(100) NOT NULL,
    channel VARCHAR(30) NOT NULL CHECK (channel IN ('in_app', 'email', 'whatsapp', 'sms')),
    subject VARCHAR(255),
    template_body TEXT NOT NULL,
    version INT DEFAULT 1,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_comm_templates_tenant_event ON communication_templates(tenant_id, event_name, channel);

-- 3. Create communication_logs table for multi-channel delivery audit
CREATE TABLE IF NOT EXISTS communication_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    event_id VARCHAR(150),
    event_name VARCHAR(100) NOT NULL,
    channel VARCHAR(30) NOT NULL CHECK (channel IN ('in_app', 'email', 'whatsapp', 'sms')),
    provider VARCHAR(50) NOT NULL,
    recipient VARCHAR(255),
    subject VARCHAR(255),
    message_body TEXT,
    status VARCHAR(30) DEFAULT 'sent' CHECK (status IN ('queued', 'processing', 'sent', 'delivered', 'failed', 'cancelled')),
    attempts INT DEFAULT 1,
    error_code VARCHAR(50),
    error_message TEXT,
    sent_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    delivered_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_comm_logs_tenant_user ON communication_logs(tenant_id, user_id);
CREATE INDEX IF NOT EXISTS idx_comm_logs_event ON communication_logs(event_id, channel);
CREATE INDEX IF NOT EXISTS idx_comm_logs_created_at ON communication_logs(created_at DESC);
