-- Migration 020: Add erp_governance_rules JSONB and annual_budget to tenant_settings

ALTER TABLE tenant_settings 
ADD COLUMN IF NOT EXISTS erp_governance_rules JSONB DEFAULT '[]'::jsonb;

ALTER TABLE tenant_settings 
ADD COLUMN IF NOT EXISTS annual_budget NUMERIC(14, 2) DEFAULT 0.00;

ALTER TABLE purchase_orders 
ADD COLUMN IF NOT EXISTS items_json JSONB DEFAULT '[]'::jsonb;

ALTER TABLE purchase_orders 
ADD COLUMN IF NOT EXISTS subtotal NUMERIC(14, 2) DEFAULT 0.00;

ALTER TABLE purchase_orders 
ADD COLUMN IF NOT EXISTS tax_amount NUMERIC(14, 2) DEFAULT 0.00;

ALTER TABLE purchase_orders 
ADD COLUMN IF NOT EXISTS notes TEXT;

ALTER TABLE purchase_orders 
ADD COLUMN IF NOT EXISTS received_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE purchase_orders DROP CONSTRAINT IF EXISTS purchase_orders_status_check;
ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_status_check 
  CHECK (status IN ('draft', 'pending_approval', 'approved', 'ordered', 'partially_received', 'received', 'fulfilled', 'cancelled'));

ALTER TABLE erp_vendors 
ADD COLUMN IF NOT EXISTS tax_id VARCHAR(100);

ALTER TABLE erp_vendors 
ADD COLUMN IF NOT EXISTS notes TEXT;

ALTER TABLE erp_vendors 
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;
