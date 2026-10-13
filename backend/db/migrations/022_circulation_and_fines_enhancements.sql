-- Migration 022: Circulation, Fines & Damaged/Lost Book Enhancements

-- 1. Extend circulation_records with fine categorization, remarks, damage details, and lost tracking
ALTER TABLE circulation_records ADD COLUMN IF NOT EXISTS fine_type VARCHAR(30) DEFAULT 'overdue';
ALTER TABLE circulation_records ADD COLUMN IF NOT EXISTS fine_status VARCHAR(30) DEFAULT 'pending';
ALTER TABLE circulation_records ADD COLUMN IF NOT EXISTS remarks TEXT;
ALTER TABLE circulation_records ADD COLUMN IF NOT EXISTS damage_reason TEXT;
ALTER TABLE circulation_records ADD COLUMN IF NOT EXISTS lost_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE circulation_records ADD COLUMN IF NOT EXISTS waived_amount DECIMAL(10, 2) DEFAULT 0.00;

-- 2. Extend circulation_events event_type constraint to support 'damaged', 'lost', 'fine_waive'
ALTER TABLE circulation_events DROP CONSTRAINT IF EXISTS circulation_events_event_type_check;
ALTER TABLE circulation_events ADD CONSTRAINT circulation_events_event_type_check 
  CHECK (event_type IN ('issue', 'return', 'renew', 'fine_payment', 'damaged', 'lost', 'fine_waive'));

-- 3. Ensure indexes on fine and circulation lookup columns
CREATE INDEX IF NOT EXISTS idx_circulation_fine_type ON circulation_records(tenant_id, fine_type);
CREATE INDEX IF NOT EXISTS idx_circulation_fine_status ON circulation_records(tenant_id, fine_status);
CREATE INDEX IF NOT EXISTS idx_circulation_lost_at ON circulation_records(tenant_id, lost_at);
