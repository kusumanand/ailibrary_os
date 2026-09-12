-- Migration 017: Multi-Branch Hardening & Cross-Branch Capabilities

-- 1. Extend branches with standard optional metadata columns
ALTER TABLE branches ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE branches ADD COLUMN IF NOT EXISTS country VARCHAR(100) DEFAULT 'India';
ALTER TABLE branches ADD COLUMN IF NOT EXISTS timezone VARCHAR(100) DEFAULT 'Asia/Kolkata';
ALTER TABLE branches ADD COLUMN IF NOT EXISTS opening_time VARCHAR(20) DEFAULT '09:00 AM';
ALTER TABLE branches ADD COLUMN IF NOT EXISTS closing_time VARCHAR(20) DEFAULT '06:00 PM';
ALTER TABLE branches ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;

-- 2. Extend book_copies status to include 'in_transit' safely
ALTER TABLE book_copies DROP CONSTRAINT IF EXISTS book_copies_status_check;
ALTER TABLE book_copies ADD CONSTRAINT book_copies_status_check 
  CHECK (status IN ('available', 'issued', 'reserved', 'in_repair', 'lost', 'damaged', 'withdrawn', 'in_transit'));

-- 3. Extend circulation_records with return_branch_id for cross-branch return tracking
ALTER TABLE circulation_records ADD COLUMN IF NOT EXISTS return_branch_id UUID REFERENCES branches(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_circulation_return_branch ON circulation_records(tenant_id, return_branch_id);

-- 4. Extend reservations with pickup_branch_id and copy_id
ALTER TABLE reservations ADD COLUMN IF NOT EXISTS pickup_branch_id UUID REFERENCES branches(id) ON DELETE SET NULL;
ALTER TABLE reservations ADD COLUMN IF NOT EXISTS copy_id UUID REFERENCES book_copies(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_reservations_pickup_branch ON reservations(tenant_id, pickup_branch_id);

-- 5. Extend book_transfers status check to support 'rejected'
ALTER TABLE book_transfers DROP CONSTRAINT IF EXISTS book_transfers_status_check;
ALTER TABLE book_transfers ADD CONSTRAINT book_transfers_status_check 
  CHECK (status IN ('requested', 'approved', 'in_transit', 'received', 'cancelled', 'rejected', 'completed'));
