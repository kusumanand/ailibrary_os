-- =============================================================================
-- Migration 013: Production Hardening & Performance Optimization Indexes
-- =============================================================================

-- 1. Circulation Records Query Optimization
CREATE INDEX IF NOT EXISTS idx_circ_tenant_status_due
ON circulation_records (tenant_id, status, due_date);

CREATE INDEX IF NOT EXISTS idx_circ_tenant_member
ON circulation_records (tenant_id, member_id, status);

-- 2. Reservations Lookup Optimization
CREATE INDEX IF NOT EXISTS idx_reservations_tenant_status_book
ON reservations (tenant_id, status, book_id);

CREATE INDEX IF NOT EXISTS idx_reservations_member
ON reservations (tenant_id, member_id, status);

-- 3. Payments and Billing Optimization
CREATE INDEX IF NOT EXISTS idx_payments_tenant_status_created
ON payments (tenant_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_payments_user_id
ON payments (user_id, status);

-- 4. Subscriptions Query Optimization
CREATE INDEX IF NOT EXISTS idx_subscriptions_tenant_status_end
ON subscriptions (tenant_id, status, end_date);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user_status
ON subscriptions (user_id, status);

-- 5. Audit Trail Telemetry Optimization
CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_timestamp
ON audit_logs (tenant_id, timestamp DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_action
ON audit_logs (action, timestamp DESC);

-- 6. Book Copies Barcode & Status Lookup
CREATE INDEX IF NOT EXISTS idx_book_copies_tenant_status
ON book_copies (tenant_id, status);
