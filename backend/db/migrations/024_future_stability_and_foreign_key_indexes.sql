-- Migration 024: Indexes for foreign keys, high-concurrency scaling, and query performance hardening
-- Prevents table locks during cascade operations and optimizes multi-tenant filtering.

-- 1. Support Tickets & Messaging
CREATE INDEX IF NOT EXISTS idx_support_ticket_messages_ticket ON support_ticket_messages(ticket_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_support_tickets_tenant_status ON support_tickets(tenant_id, status, created_at DESC);

-- 2. Circulation & Inventory History
CREATE INDEX IF NOT EXISTS idx_circulation_events_circ_id ON circulation_events(circulation_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_circulation_records_copy ON circulation_records(copy_id);
CREATE INDEX IF NOT EXISTS idx_reservations_copy ON reservations(copy_id);
CREATE INDEX IF NOT EXISTS idx_book_transfers_from_branch ON book_transfers(from_branch_id);
CREATE INDEX IF NOT EXISTS idx_book_transfers_to_branch ON book_transfers(to_branch_id);

-- 3. Staff, Users & Branch Scoping
CREATE INDEX IF NOT EXISTS idx_users_tenant_branch ON users(tenant_id, branch_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_tenant ON user_sessions(tenant_id, user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_tenant_user ON refresh_tokens(tenant_id, user_id);

-- 4. ERP Procurement & Fiscal Administration
CREATE INDEX IF NOT EXISTS idx_erp_vendors_tenant ON erp_vendors(tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_tenant_status ON purchase_orders(tenant_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_vendor ON purchase_orders(vendor_id);
CREATE INDEX IF NOT EXISTS idx_fiscal_years_tenant ON fiscal_years(tenant_id);

-- 5. Digital Library & Physical Shelf Layouts
CREATE INDEX IF NOT EXISTS idx_digital_reading_bookmarks_user_book ON digital_reading_bookmarks(tenant_id, user_id, digital_book_id);
CREATE INDEX IF NOT EXISTS idx_rack_locations_tenant_branch ON rack_locations(tenant_id, branch_id);
CREATE INDEX IF NOT EXISTS idx_library_holidays_tenant_branch ON library_holidays(tenant_id, branch_id);

-- 6. Audit Logging & Security Telemetry
CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_user ON audit_logs(tenant_id, user_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_branch ON audit_logs(tenant_id, branch_id, timestamp DESC);
