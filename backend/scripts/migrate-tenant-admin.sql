-- AI Library OS: Tenant Admin Non-Destructive Enhancements & Indexes Migration

-- 1. Ensure Multi-Tenant Composite Indexes
CREATE INDEX IF NOT EXISTS idx_circulation_overdue_tenant ON circulation_records(tenant_id, due_date, status) WHERE status IN ('issued', 'overdue');
CREATE INDEX IF NOT EXISTS idx_circulation_member_status ON circulation_records(tenant_id, member_id, status);
CREATE INDEX IF NOT EXISTS idx_reservations_tenant_pending ON reservations(tenant_id, book_id, status) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS idx_book_transfers_tenant ON book_transfers(tenant_id, requested_at DESC);
CREATE INDEX IF NOT EXISTS idx_budget_allocations_tenant ON budget_allocations(tenant_id);
CREATE INDEX IF NOT EXISTS idx_notifications_recipient_unread ON notifications(recipient_id, is_read) WHERE is_read = false;
CREATE INDEX IF NOT EXISTS idx_audit_logs_action_tenant ON audit_logs(tenant_id, action, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_users_tenant_role ON users(tenant_id, role, is_active);

-- 2. Tenant Role Permissions Table (Ensured)
CREATE TABLE IF NOT EXISTS tenant_role_permissions (
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    role VARCHAR(50) NOT NULL,
    permission_id VARCHAR(100) NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, role, permission_id)
);
CREATE INDEX IF NOT EXISTS idx_tenant_role_perms ON tenant_role_permissions(tenant_id, role);
