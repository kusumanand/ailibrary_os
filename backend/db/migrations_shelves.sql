-- Dedicated Shelf Management & Location Hierarchy Schema Migration

CREATE TABLE IF NOT EXISTS shelves (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    floor VARCHAR(100) NOT NULL DEFAULT 'Ground Floor',
    section VARCHAR(150) NOT NULL DEFAULT 'General',
    rack_number VARCHAR(100) NOT NULL DEFAULT 'R-01',
    name VARCHAR(255) NOT NULL,
    code VARCHAR(100) NOT NULL,
    capacity INT NOT NULL DEFAULT 100 CHECK (capacity > 0),
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'full')),
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_tenant_shelf_code UNIQUE (tenant_id, code)
);

CREATE INDEX IF NOT EXISTS idx_shelves_tenant ON shelves(tenant_id);
CREATE INDEX IF NOT EXISTS idx_shelves_branch ON shelves(tenant_id, branch_id);
CREATE INDEX IF NOT EXISTS idx_shelves_code ON shelves(tenant_id, code);
CREATE INDEX IF NOT EXISTS idx_shelves_status ON shelves(tenant_id, status);

ALTER TABLE book_copies ADD COLUMN IF NOT EXISTS shelf_id UUID REFERENCES shelves(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_book_copies_shelf ON book_copies(tenant_id, shelf_id);
