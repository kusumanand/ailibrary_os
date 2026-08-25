-- Phase 5: allow platform-level audit entries (super_admin actions have no tenant).
ALTER TABLE audit_logs ALTER COLUMN tenant_id DROP NOT NULL;