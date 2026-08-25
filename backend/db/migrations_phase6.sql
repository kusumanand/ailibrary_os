-- Phase 6: tenant-level library settings (general info, holidays, fine
-- policy defaults, notification channel toggles). One row per tenant.

CREATE TABLE IF NOT EXISTS tenant_settings (
    tenant_id UUID PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
    library_name VARCHAR(255),
    address TEXT,
    opening_time TIME DEFAULT '09:00',
    closing_time TIME DEFAULT '18:00',
    fine_grace_period_days INT DEFAULT 0,
    max_renewals INT DEFAULT 2,
    holidays JSONB DEFAULT '[]'::jsonb,
    email_notifications_enabled BOOLEAN DEFAULT TRUE,
    sms_notifications_enabled BOOLEAN DEFAULT FALSE,
    whatsapp_notifications_enabled BOOLEAN DEFAULT FALSE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Seed a default settings row for every existing tenant so GET never 404s.
INSERT INTO tenant_settings (tenant_id, library_name)
SELECT id, name FROM tenants
ON CONFLICT (tenant_id) DO NOTHING;
