-- Migration Script: Member Directory & Member Management Enhancements

-- 1. Extend Users Table with Card & Profile Attributes
ALTER TABLE users ADD COLUMN IF NOT EXISTS card_number VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS card_barcode VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS card_status VARCHAR(20) DEFAULT 'active' CHECK (card_status IN ('active', 'inactive', 'replaced', 'expired', 'blocked', 'suspended'));
ALTER TABLE users ADD COLUMN IF NOT EXISTS card_issued_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS card_expires_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE users ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS city VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS state VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS pincode VARCHAR(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS date_of_birth DATE;

ALTER TABLE users ADD COLUMN IF NOT EXISTS suspension_reason TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS suspended_by UUID REFERENCES users(id) ON DELETE SET NULL;

-- 2. Member Internal Notes Table
CREATE TABLE IF NOT EXISTS member_notes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    member_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    author_id UUID REFERENCES users(id) ON DELETE SET NULL,
    note TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Member Card History Tracking Table
CREATE TABLE IF NOT EXISTS member_card_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    member_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    card_number VARCHAR(100) NOT NULL,
    card_barcode VARCHAR(100) NOT NULL,
    reason VARCHAR(100) DEFAULT 'replacement',
    issued_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    deactivated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Create Indexes for High Performance Server Search & Isolation
CREATE INDEX IF NOT EXISTS idx_users_tenant_card_number ON users(tenant_id, card_number);
CREATE INDEX IF NOT EXISTS idx_users_tenant_card_barcode ON users(tenant_id, card_barcode);
CREATE INDEX IF NOT EXISTS idx_users_tenant_role_status ON users(tenant_id, role, is_active);
CREATE INDEX IF NOT EXISTS idx_member_notes_member ON member_notes(tenant_id, member_id);
CREATE INDEX IF NOT EXISTS idx_member_card_history_member ON member_card_history(tenant_id, member_id);

-- 5. Backfill card details for existing members where null
UPDATE users
SET card_number = COALESCE(card_number, 'LC-' || UPPER(SUBSTRING(id::text, 1, 8))),
    card_barcode = COALESCE(card_barcode, 'MEM-' || UPPER(SUBSTRING(id::text, 1, 8)))
WHERE role = 'member' AND (card_number IS NULL OR card_barcode IS NULL);
