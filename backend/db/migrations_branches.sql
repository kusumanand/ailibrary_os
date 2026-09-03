-- Migration Script: Multi-Branch Management Enhancements

-- 1. Extend Branches Table
ALTER TABLE branches ADD COLUMN IF NOT EXISTS city VARCHAR(100);
ALTER TABLE branches ADD COLUMN IF NOT EXISTS state VARCHAR(100);
ALTER TABLE branches ADD COLUMN IF NOT EXISTS pincode VARCHAR(20);
ALTER TABLE branches ADD COLUMN IF NOT EXISTS branch_type VARCHAR(50) DEFAULT 'academic';
ALTER TABLE branches ADD COLUMN IF NOT EXISTS manager_id UUID REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE branches ADD COLUMN IF NOT EXISTS operating_hours VARCHAR(100);
ALTER TABLE branches ADD COLUMN IF NOT EXISTS holiday_calendar TEXT;

-- 2. Book Copy Transfers Table
CREATE TABLE IF NOT EXISTS book_transfers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    from_branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    to_branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    copy_id UUID NOT NULL REFERENCES book_copies(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'requested' CHECK (status IN ('requested', 'approved', 'in_transit', 'received', 'cancelled')),
    requested_by UUID REFERENCES users(id) ON DELETE SET NULL,
    approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
    reason TEXT,
    requested_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    transferred_at TIMESTAMP WITH TIME ZONE
);

-- 3. Create High Performance Indexes
CREATE INDEX IF NOT EXISTS idx_branches_tenant_code ON branches(tenant_id, code);
CREATE INDEX IF NOT EXISTS idx_branches_tenant_status ON branches(tenant_id, is_active);
CREATE INDEX IF NOT EXISTS idx_book_transfers_tenant ON book_transfers(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_book_transfers_copy ON book_transfers(tenant_id, copy_id);
