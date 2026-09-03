-- Issue & Return Self-Service Kiosk Schema Migration

CREATE TABLE IF NOT EXISTS kiosks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    kiosk_code VARCHAR(100) NOT NULL,
    name VARCHAR(255) NOT NULL,
    ip_address VARCHAR(100),
    status VARCHAR(20) DEFAULT 'online' CHECK (status IN ('online', 'offline', 'maintenance')),
    last_active_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_tenant_kiosk_code UNIQUE (tenant_id, kiosk_code)
);

CREATE INDEX IF NOT EXISTS idx_kiosks_tenant ON kiosks(tenant_id);
CREATE INDEX IF NOT EXISTS idx_kiosks_branch ON kiosks(tenant_id, branch_id);
CREATE INDEX IF NOT EXISTS idx_kiosks_code ON kiosks(tenant_id, kiosk_code);

ALTER TABLE circulation_records ADD COLUMN IF NOT EXISTS kiosk_id UUID REFERENCES kiosks(id) ON DELETE SET NULL;
ALTER TABLE circulation_records ADD COLUMN IF NOT EXISTS staff_override_by UUID REFERENCES users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_circulation_kiosk ON circulation_records(tenant_id, kiosk_id);
