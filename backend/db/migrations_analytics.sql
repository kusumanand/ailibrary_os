-- Migration Script: AI Analytics & Intelligence Enhancements

-- 1. Analytics Alerts Table
CREATE TABLE IF NOT EXISTS analytics_alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    branch_id UUID REFERENCES branches(id) ON DELETE CASCADE,
    alert_type VARCHAR(50) NOT NULL,
    severity VARCHAR(20) DEFAULT 'medium' CHECK (severity IN ('high', 'medium', 'low')),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    metric_value NUMERIC(12,2),
    threshold_value NUMERIC(12,2),
    is_acknowledged BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Create High Performance Indexes for Analytics Telemetry
CREATE INDEX IF NOT EXISTS idx_circulation_tenant_issued ON circulation_records(tenant_id, issued_at);
CREATE INDEX IF NOT EXISTS idx_circulation_tenant_returned ON circulation_records(tenant_id, returned_at);
CREATE INDEX IF NOT EXISTS idx_circulation_tenant_branch ON circulation_records(tenant_id, branch_id);
CREATE INDEX IF NOT EXISTS idx_book_copies_tenant_branch ON book_copies(tenant_id, branch_id, status);
CREATE INDEX IF NOT EXISTS idx_analytics_alerts_tenant ON analytics_alerts(tenant_id, severity, is_acknowledged);
