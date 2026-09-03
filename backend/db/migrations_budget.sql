-- Migration Script: Complete Budget Management & Allocations Schema

-- 1. Enhance fiscal_budgets table
ALTER TABLE fiscal_budgets ADD COLUMN IF NOT EXISTS name VARCHAR(255);
ALTER TABLE fiscal_budgets ADD COLUMN IF NOT EXISTS code VARCHAR(50);
ALTER TABLE fiscal_budgets ADD COLUMN IF NOT EXISTS fiscal_year VARCHAR(50) DEFAULT '2026-2027';
ALTER TABLE fiscal_budgets ADD COLUMN IF NOT EXISTS budget_type VARCHAR(100) DEFAULT 'Annual Acquisition';
ALTER TABLE fiscal_budgets ADD COLUMN IF NOT EXISTS currency VARCHAR(10) DEFAULT 'INR';
ALTER TABLE fiscal_budgets ADD COLUMN IF NOT EXISTS total_budget NUMERIC(14,2) NOT NULL DEFAULT 0.00;
ALTER TABLE fiscal_budgets ADD COLUMN IF NOT EXISTS scope VARCHAR(50) DEFAULT 'tenant';
ALTER TABLE fiscal_budgets ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE fiscal_budgets ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'draft';
ALTER TABLE fiscal_budgets ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE fiscal_budgets ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE fiscal_budgets ADD COLUMN IF NOT EXISTS rejection_reason TEXT;
ALTER TABLE fiscal_budgets ADD COLUMN IF NOT EXISTS approval_date TIMESTAMP WITH TIME ZONE;
ALTER TABLE fiscal_budgets ADD COLUMN IF NOT EXISTS closing_notes TEXT;
ALTER TABLE fiscal_budgets ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;

-- 2. Budget Allocations Table (Category-wise and branch-wise breakdown)
CREATE TABLE IF NOT EXISTS budget_allocations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    budget_id UUID NOT NULL REFERENCES fiscal_budgets(id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    category VARCHAR(100) NOT NULL,
    allocated_amount NUMERIC(14,2) NOT NULL DEFAULT 0.00,
    committed_amount NUMERIC(14,2) NOT NULL DEFAULT 0.00,
    spent_amount NUMERIC(14,2) NOT NULL DEFAULT 0.00,
    branch_id UUID REFERENCES branches(id) ON DELETE SET NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Budget Revisions Table (Formal change audit)
CREATE TABLE IF NOT EXISTS budget_revisions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    budget_id UUID NOT NULL REFERENCES fiscal_budgets(id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    revision_number INT NOT NULL DEFAULT 1,
    previous_amount NUMERIC(14,2) NOT NULL,
    revised_amount NUMERIC(14,2) NOT NULL,
    reason TEXT NOT NULL,
    requested_by UUID REFERENCES users(id) ON DELETE SET NULL,
    approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
    status VARCHAR(50) DEFAULT 'approved',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Purchase Orders Budget Linking
ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS budget_id UUID REFERENCES fiscal_budgets(id) ON DELETE SET NULL;
ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS budget_category VARCHAR(100);

-- 5. Indexes
CREATE INDEX IF NOT EXISTS idx_fiscal_budgets_status ON fiscal_budgets(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_budget_allocations_budget ON budget_allocations(budget_id);
CREATE INDEX IF NOT EXISTS idx_budget_allocations_tenant ON budget_allocations(tenant_id);
CREATE INDEX IF NOT EXISTS idx_budget_revisions_budget ON budget_revisions(budget_id);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_budget ON purchase_orders(budget_id);
