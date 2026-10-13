-- Phase 3: dashboard operational records and aggregation indexes.
ALTER TABLE users ADD COLUMN IF NOT EXISTS membership_plan_id UUID REFERENCES membership_plans(id) ON DELETE SET NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS membership_expiry DATE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS qr_code_id VARCHAR(100);
ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS items_description TEXT;
CREATE TABLE IF NOT EXISTS reservations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'ready', 'fulfilled', 'cancelled', 'expired')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  fulfilled_at TIMESTAMP WITH TIME ZONE
);

CREATE TABLE IF NOT EXISTS circulation_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  circulation_id UUID REFERENCES circulation_records(id) ON DELETE SET NULL,
  actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
  event_type VARCHAR(20) NOT NULL CHECK (event_type IN ('issue','return','renew','fine_payment')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_books_tenant_category ON books(tenant_id, category);
CREATE INDEX IF NOT EXISTS idx_copies_tenant_status ON book_copies(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_circulation_tenant_issued ON circulation_records(tenant_id, issued_at DESC);
CREATE INDEX IF NOT EXISTS idx_circulation_tenant_returned ON circulation_records(tenant_id, returned_at DESC);
CREATE INDEX IF NOT EXISTS idx_circulation_tenant_due_open ON circulation_records(tenant_id, due_date) WHERE status IN ('issued', 'overdue');
CREATE INDEX IF NOT EXISTS idx_reservations_tenant_status ON reservations(tenant_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_circulation_events_tenant_time ON circulation_events(tenant_id, created_at DESC);
