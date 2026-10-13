-- Migration 023: Fine Payments History & Normalized Transaction Returns
-- Provides dedicated normalized payment history for circulation fine settlements and partial payments

CREATE TABLE IF NOT EXISTS fine_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    circulation_id UUID REFERENCES circulation_records(id) ON DELETE CASCADE,
    member_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
    payment_type VARCHAR(50) NOT NULL DEFAULT 'fine_payment',
    payment_method VARCHAR(50) NOT NULL DEFAULT 'cash',
    status VARCHAR(30) NOT NULL DEFAULT 'paid', -- 'paid', 'partially_paid', 'unpaid', 'waived'
    receipt_number VARCHAR(100),
    notes TEXT,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_fine_payments_tenant_circ ON fine_payments(tenant_id, circulation_id);
CREATE INDEX IF NOT EXISTS idx_fine_payments_tenant_member ON fine_payments(tenant_id, member_id);
CREATE INDEX IF NOT EXISTS idx_fine_payments_created_at ON fine_payments(tenant_id, created_at DESC);
