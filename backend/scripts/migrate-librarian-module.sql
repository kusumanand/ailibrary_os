-- AI Library OS: Librarian Module Enhancements & Indexes Migration

-- 1. Branch-scoped performance indexes
CREATE INDEX IF NOT EXISTS idx_circulation_branch_status ON circulation_records(tenant_id, branch_id, status);
CREATE INDEX IF NOT EXISTS idx_book_copies_branch_status ON book_copies(tenant_id, branch_id, status);
CREATE INDEX IF NOT EXISTS idx_book_copies_branch_cond ON book_copies(tenant_id, branch_id, condition);

-- 2. Ensure granular permissions for Librarian
INSERT INTO permissions (id, name, domain, description) VALUES
('DASHBOARD_VIEW', 'View Operational Dashboard', 'General', 'View library operational metrics and KPIs'),
('BOOK_COPY_VIEW', 'View Book Physical Copies', 'Books', 'View copy status, barcode, condition and branch'),
('BOOK_COPY_CREATE', 'Create Book Physical Copies', 'Books', 'Add new copies with barcodes'),
('BOOK_COPY_UPDATE', 'Update Book Physical Copies', 'Books', 'Update copy condition and status'),
('CIRCULATION_ISSUE', 'Issue Book Copies', 'Circulation', 'Checkout book copies to members'),
('CIRCULATION_RETURN', 'Return Book Copies', 'Circulation', 'Process returned book copies and calculate fines'),
('CIRCULATION_RENEW', 'Renew Book Loans', 'Circulation', 'Renew and extend due dates on loans'),
('RESERVATION_APPROVE', 'Approve Reservations', 'Circulation', 'Approve and hold book copies for members'),
('RESERVATION_UPDATE', 'Update Hold Status', 'Circulation', 'Mark holds ready for pickup or cancel'),
('INVENTORY_VIEW', 'View Library Inventory', 'Inventory', 'View stock distribution across branches and racks'),
('INVENTORY_UPDATE', 'Update Inventory Status', 'Inventory', 'Mark copies lost, damaged, or under repair'),
('NOTIFICATION_VIEW', 'View In-App Notifications', 'Notifications', 'View alerts and reminders'),
('AUDIT_VIEW_LIMITED', 'View Operational Audit Log', 'Administration', 'View branch activity audit history')
ON CONFLICT (id) DO NOTHING;

-- 3. Grant defaults to Librarian & Tenant Admin
INSERT INTO role_permissions (role, permission_id) VALUES
('librarian', 'DASHBOARD_VIEW'), ('librarian', 'BOOK_COPY_VIEW'), ('librarian', 'BOOK_COPY_CREATE'), ('librarian', 'BOOK_COPY_UPDATE'),
('librarian', 'CIRCULATION_ISSUE'), ('librarian', 'CIRCULATION_RETURN'), ('librarian', 'CIRCULATION_RENEW'),
('librarian', 'RESERVATION_APPROVE'), ('librarian', 'RESERVATION_UPDATE'),
('librarian', 'INVENTORY_VIEW'), ('librarian', 'INVENTORY_UPDATE'),
('librarian', 'NOTIFICATION_VIEW'), ('librarian', 'AUDIT_VIEW_LIMITED'),
('tenant_admin', 'DASHBOARD_VIEW'), ('tenant_admin', 'BOOK_COPY_VIEW'), ('tenant_admin', 'BOOK_COPY_CREATE'), ('tenant_admin', 'BOOK_COPY_UPDATE'),
('tenant_admin', 'CIRCULATION_ISSUE'), ('tenant_admin', 'CIRCULATION_RETURN'), ('tenant_admin', 'CIRCULATION_RENEW'),
('tenant_admin', 'RESERVATION_APPROVE'), ('tenant_admin', 'RESERVATION_UPDATE'),
('tenant_admin', 'INVENTORY_VIEW'), ('tenant_admin', 'INVENTORY_UPDATE'),
('tenant_admin', 'NOTIFICATION_VIEW'), ('tenant_admin', 'AUDIT_VIEW_LIMITED')
ON CONFLICT (role, permission_id) DO NOTHING;
