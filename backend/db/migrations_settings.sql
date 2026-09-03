-- Migration Script: System Settings Engine Enhancements

-- 1. Upgrade tenant_settings table with core profile, rules, and configuration
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS code VARCHAR(50);
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS email VARCHAR(255);
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS phone VARCHAR(50);
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS website VARCHAR(255);
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS city VARCHAR(100);
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS state VARCHAR(100);
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS country VARCHAR(100) DEFAULT 'India';
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS timezone VARCHAR(100) DEFAULT 'Asia/Kolkata';
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS currency VARCHAR(20) DEFAULT 'INR';
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS date_format VARCHAR(50) DEFAULT 'DD/MM/YYYY';
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS time_format VARCHAR(50) DEFAULT '12H';
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS barcode_prefix VARCHAR(50) DEFAULT 'LIB';
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS auto_generate_barcode BOOLEAN DEFAULT true;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS ai_enabled BOOLEAN DEFAULT true;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS drm_enabled BOOLEAN DEFAULT true;

-- 2. Digital Rights Management (DRM) Policies
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS max_concurrent_sessions INT DEFAULT 2;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS heartbeat_timeout_minutes INT DEFAULT 15;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS max_digital_borrow_days INT DEFAULT 14;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS watermark_enabled BOOLEAN DEFAULT true;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS restrict_clipboard BOOLEAN DEFAULT true;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS offline_lease_enabled BOOLEAN DEFAULT false;

-- 3. ERP, Procurement & Budget Governance Rules
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS fiscal_year_start VARCHAR(50) DEFAULT 'April';
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS po_approval_threshold NUMERIC(12, 2) DEFAULT 50000;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS default_tax_rate NUMERIC(5, 2) DEFAULT 18;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS strict_budget_lock BOOLEAN DEFAULT true;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS auto_encumber_funds BOOLEAN DEFAULT true;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS default_payment_terms VARCHAR(50) DEFAULT 'NET_30';

-- 4. AI Intelligence & Automation Rules
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS ai_auto_catalog BOOLEAN DEFAULT true;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS ai_overdue_risk_scoring BOOLEAN DEFAULT true;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS ai_recommendations BOOLEAN DEFAULT true;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS ai_semantic_search BOOLEAN DEFAULT true;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS ai_insight_cadence VARCHAR(50) DEFAULT 'daily';

-- 5. Member Rules & Circulation Defaults
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS max_books_per_member INT DEFAULT 5;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS default_loan_period_days INT DEFAULT 14;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS max_reservations_per_member INT DEFAULT 3;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS member_self_registration_enabled BOOLEAN DEFAULT true;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS member_auto_approval_enabled BOOLEAN DEFAULT false;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS member_id_prefix VARCHAR(50) DEFAULT 'MEM';

-- 6. Appearance & Branding Customizations
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS primary_color VARCHAR(50) DEFAULT '#8b5cf6';
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS logo_url TEXT;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS ui_density VARCHAR(20) DEFAULT 'comfortable';

-- 7. System Configuration Overrides Table
CREATE TABLE IF NOT EXISTS system_config_overrides (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    setting_key VARCHAR(100) NOT NULL,
    setting_value TEXT NOT NULL,
    setting_category VARCHAR(50) DEFAULT 'general',
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_tenant_setting_key UNIQUE (tenant_id, setting_key)
);

-- 8. High Performance Indexes
CREATE INDEX IF NOT EXISTS idx_tenant_settings_tenant ON tenant_settings(tenant_id);
CREATE INDEX IF NOT EXISTS idx_system_config_key ON system_config_overrides(tenant_id, setting_key);
