-- Migration Script: DRM Digital Reader Security & Device Hardening

-- 1. Digital Registered User Devices Table
CREATE TABLE IF NOT EXISTS digital_user_devices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    device_id VARCHAR(100) NOT NULL,
    device_name VARCHAR(150) DEFAULT 'Desktop Web Browser',
    device_type VARCHAR(50) DEFAULT 'browser',
    last_active TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'blocked', 'revoked')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(tenant_id, user_id, device_id)
);

-- 2. Add device_id and device_name to digital_sessions if not existing
ALTER TABLE digital_sessions ADD COLUMN IF NOT EXISTS device_id VARCHAR(100);
ALTER TABLE digital_sessions ADD COLUMN IF NOT EXISTS device_name VARCHAR(150) DEFAULT 'Web Reader';

-- 3. Add max_devices_per_user to digital_books if not existing
ALTER TABLE digital_books ADD COLUMN IF NOT EXISTS max_devices_per_user INT DEFAULT 3;

-- 4. High Performance Multi-Tenant Indexes
CREATE INDEX IF NOT EXISTS idx_digital_devices_user ON digital_user_devices(tenant_id, user_id, status);
CREATE INDEX IF NOT EXISTS idx_digital_sessions_device ON digital_sessions(tenant_id, user_id, device_id);
