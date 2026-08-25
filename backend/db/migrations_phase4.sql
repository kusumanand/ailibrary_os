-- Phase 4: soft-delete support for books, branches, and staff/members.
-- Hard deletes would cascade through book_copies -> circulation_records
-- (books, branches) via existing FK constraints, destroying real history.
-- We deactivate instead of deleting.

ALTER TABLE books ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;
ALTER TABLE branches ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;

CREATE INDEX IF NOT EXISTS idx_books_tenant_active ON books(tenant_id, is_active);
CREATE INDEX IF NOT EXISTS idx_branches_tenant_active ON branches(tenant_id, is_active);
CREATE INDEX IF NOT EXISTS idx_users_tenant_active ON users(tenant_id, is_active);
