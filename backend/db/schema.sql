-- AI Powered Multi-Tenant Library Operating System Database Schema
-- PostgreSQL with Row Level Security (RLS) and Tenant Isolation

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Tenants & Subscriptions
CREATE TABLE tenants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    subdomain VARCHAR(100) UNIQUE NOT NULL,
    subscription_tier VARCHAR(20) NOT NULL CHECK (subscription_tier IN ('basic', 'standard', 'premium')),
    is_active BOOLEAN DEFAULT TRUE,
    max_branches INT DEFAULT 1,
    max_books INT DEFAULT 5000,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Branches
CREATE TABLE branches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) NOT NULL,
    address TEXT,
    contact_phone VARCHAR(50),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_tenant_branch_code UNIQUE (tenant_id, code)
);

-- 2.5 Membership Plans
CREATE TABLE membership_plans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    max_books_allowed INT DEFAULT 3,
    max_borrow_days INT DEFAULT 14,
    fine_per_day DECIMAL(10, 2) DEFAULT 2.00,
    monthly_fee DECIMAL(10, 2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Users & RBAC
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    branch_id UUID REFERENCES branches(id) ON DELETE SET NULL,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(30) NOT NULL CHECK (role IN ('super_admin', 'tenant_admin', 'librarian', 'assistant_librarian', 'member', 'guest')),
    phone_number VARCHAR(50),
    two_factor_enabled BOOLEAN DEFAULT FALSE,
    two_factor_secret VARCHAR(255),
    wallet_balance DECIMAL(10, 2) DEFAULT 0.00,
    is_active BOOLEAN DEFAULT TRUE,
    membership_plan_id UUID REFERENCES membership_plans(id) ON DELETE SET NULL,
    membership_expiry DATE,
    qr_code_id VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_tenant_user_email UNIQUE (tenant_id, email)
);

-- Phase 1 Refresh Tokens
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    revoked_at TIMESTAMP WITH TIME ZONE,
    replaced_by VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_refresh_token_hash UNIQUE (token_hash)
);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_expires ON refresh_tokens(expires_at);

-- Phase 2 RBAC Tables
CREATE TABLE IF NOT EXISTS permissions (
    id VARCHAR(100) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    domain VARCHAR(50) NOT NULL,
    description TEXT
);

CREATE TABLE IF NOT EXISTS role_permissions (
    role VARCHAR(50) NOT NULL,
    permission_id VARCHAR(100) NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role, permission_id)
);

CREATE TABLE IF NOT EXISTS tenant_role_permissions (
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    role VARCHAR(50) NOT NULL,
    permission_id VARCHAR(100) NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, role, permission_id)
);
CREATE INDEX IF NOT EXISTS idx_tenant_role_perms ON tenant_role_permissions(tenant_id, role);

CREATE TABLE IF NOT EXISTS subscription_plans (
    id VARCHAR(20) PRIMARY KEY CHECK (id IN ('basic', 'standard', 'premium')),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    billing_period VARCHAR(20) DEFAULT 'monthly',
    max_branches INT DEFAULT 1,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO subscription_plans (id, name, description, price, billing_period, max_branches, is_active) VALUES
('basic', 'Basic', 'Single branch libraries & school reading rooms', 199.00, 'monthly', 1, true),
('standard', 'Standard', 'Multi-branch public libraries & municipal networks', 299.00, 'monthly', 5, true),
('premium', 'Premium', 'University systems & large multi-branch networks', 399.00, 'monthly', 999, true)
ON CONFLICT (id) DO UPDATE SET 
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  price = EXCLUDED.price,
  max_branches = EXCLUDED.max_branches;

CREATE TABLE IF NOT EXISTS plan_feature_flags (
    plan VARCHAR(20) NOT NULL CHECK (plan IN ('basic', 'standard', 'premium')),
    feature_flag VARCHAR(100) NOT NULL,
    is_enabled BOOLEAN DEFAULT TRUE,
    PRIMARY KEY (plan, feature_flag)
);

-- Seed Phase 2 Permissions
INSERT INTO permissions (id, name, domain, description) VALUES
('BOOK_VIEW', 'View Books Catalog', 'Books', 'View books catalog and physical inventory'),
('BOOK_SEARCH', 'Search Books', 'Books', 'Search books catalog'),
('BOOK_CREATE', 'Create Book Catalog Entry', 'Books', 'Add new books to catalog'),
('BOOK_UPDATE', 'Update Book Details', 'Books', 'Modify book metadata and copies'),
('BOOK_DELETE', 'Delete Book', 'Books', 'Delete books from catalog'),
('BOOK_BULK_IMPORT', 'Bulk Import Books', 'Books', 'Import books in bulk via CSV/XLS'),
('BOOK_BARCODE_SCAN', 'Barcode Scanning', 'Books', 'Scan barcode tags for physical operations'),
('BOOK_RFID_SCAN', 'RFID Scanning', 'Books', 'Scan RFID tags for physical operations'),
('MEMBER_VIEW', 'View Members', 'Members', 'View member profiles and lists'),
('MEMBER_CREATE', 'Register Member', 'Members', 'Register new library members'),
('MEMBER_UPDATE', 'Update Member', 'Members', 'Update member profile details'),
('MEMBER_DELETE', 'Delete Member', 'Members', 'Delete or deactivate member accounts'),
('MEMBERSHIP_MANAGE', 'Manage Membership Plans', 'Members', 'Configure membership tiers and pricing'),
('MEMBER_WALLET_MANAGE', 'Manage Member Wallets', 'Members', 'Deposit/deduct funds from member wallet'),
('MY_PROFILE', 'View/Edit Own Profile', 'Members', 'Member self-service profile'),
('MY_BORROWED_BOOKS', 'View Own Borrowed Books', 'Members', 'Member self-service active loans'),
('MY_BORROWING_HISTORY', 'View Own Loan History', 'Members', 'Member self-service loan history'),
('MY_WALLET', 'View Own Wallet', 'Members', 'Member self-service wallet balance and transactions'),
('MY_DIGITAL_ID', 'View Own Digital ID', 'Members', 'Member self-service QR digital ID card'),
('CIRCULATION_VIEW', 'View Circulation Records', 'Circulation', 'View active loans and history'),
('BOOK_ISSUE', 'Issue Book', 'Circulation', 'Issue book copies to members'),
('BOOK_RETURN', 'Return Book', 'Circulation', 'Process returned books and calculate fines'),
('BOOK_RENEW', 'Renew Book Loan', 'Circulation', 'Extend due date of active loans'),
('RESERVATION_MANAGE', 'Manage Reservations', 'Circulation', 'Manage holds and book reservation queues'),
('RESERVATION_VIEW', 'View Holds Queue', 'Circulation', 'View holds queue'),
('BOOK_RESERVE', 'Reserve Book', 'Circulation', 'Member self-service book reservation'),
('FINE_VIEW', 'View Fines Log', 'Fines', 'View accrued and collected fines'),
('FINE_CONFIGURE', 'Configure Fine Rules', 'Fines', 'Set overdue fine rates and grace periods'),
('FINE_COLLECT', 'Collect Fine Payment', 'Fines', 'Collect fine payments from members'),
('FINE_PARTIAL_PAYMENT', 'Process Partial Fine Payment', 'Fines', 'Accept partial fine payments'),
('MY_FINE_VIEW', 'View Own Fines', 'Fines', 'Member view of accrued fines'),
('MY_FINE_PAYMENT', 'Pay Own Fines', 'Fines', 'Member fine payment via wallet or gateway'),
('STAFF_VIEW', 'View Staff List', 'Staff', 'View tenant staff accounts'),
('STAFF_CREATE', 'Create Staff Account', 'Staff', 'Add new librarians and assistants'),
('STAFF_UPDATE', 'Update Staff Account', 'Staff', 'Modify staff user information'),
('STAFF_DELETE', 'Delete Staff Account', 'Staff', 'Remove staff access'),
('STAFF_PERMISSION_MANAGE', 'Manage Staff Permissions', 'Staff', 'Assign custom roles and permissions to staff'),
('REPORT_VIEW', 'View System Reports', 'Reports', 'View basic and operational reports'),
('REPORT_EXPORT', 'Export Reports', 'Reports', 'Export reports to CSV/PDF'),
('CUSTOM_REPORT_CREATE', 'Custom Report Builder', 'Reports', 'Build custom data queries and reports'),
('BRANCH_VIEW', 'View Branches', 'Branches', 'View library branch locations'),
('BRANCH_CREATE', 'Add Branch', 'Branches', 'Create new branch location'),
('BRANCH_UPDATE', 'Update Branch', 'Branches', 'Modify branch location info'),
('BRANCH_DELETE', 'Delete Branch', 'Branches', 'Deactivate or delete branch location'),
('VENDOR_VIEW', 'View ERP Vendors', 'ERP', 'View vendor directory'),
('VENDOR_MANAGE', 'Manage ERP Vendors', 'ERP', 'Create and edit vendor details'),
('PURCHASE_ORDER_MANAGE', 'Manage Purchase Orders', 'ERP', 'Create and approve purchase orders'),
('BUDGET_MANAGE', 'Manage Department Budgets', 'ERP', 'Allocate and monitor procurement budgets'),
('DIGITAL_LIBRARY_VIEW', 'View Digital E-Books', 'Digital Library', 'Access digital e-book reader'),
('EBOOK_MANAGE', 'Manage E-Book Assets', 'Digital Library', 'Upload and catalog digital books'),
('DRM_MANAGE', 'DRM Access Control', 'Digital Library', 'Configure DRM and copy protection rules'),
('AI_INSIGHTS_VIEW', 'View AI Dashboard', 'AI', 'View automated library analytics'),
('AI_RECOMMENDATIONS', 'AI Book Recommendations', 'AI', 'Get personalized reading recommendations'),
('AI_DEMAND_FORECAST', 'AI Demand Forecasting', 'AI', 'Forecast book circulation demand'),
('AI_DEAD_STOCK', 'AI Dead Stock Detection', 'AI', 'Detect stagnant inventory'),
('READING_ANALYTICS', 'Reading Behavior Analytics', 'AI', 'Analyze reader engagement trends'),
('SUBSCRIPTION_VIEW', 'View Tenant Subscription', 'Administration', 'View plan details and usage metrics'),
('SUBSCRIPTION_MANAGE', 'Manage Tenant Subscription', 'Administration', 'Upgrade or switch subscription tier'),
('TENANT_SETTINGS_VIEW', 'View Tenant Settings', 'Administration', 'View organizational settings'),
('TENANT_SETTINGS_MANAGE', 'Manage Tenant Settings', 'Administration', 'Configure tenant branding and policies'),
('AUDIT_LOG_VIEW', 'View Security Audit Logs', 'Administration', 'Inspect user access and audit trails'),
('SYSTEM_SETTINGS', 'Manage System Settings', 'Administration', 'Global platform configurations'),
('TENANT_MANAGEMENT', 'Platform Tenant Management', 'Super Admin', 'Create, suspend, and delete tenants'),
('SUBSCRIPTION_MANAGEMENT', 'Platform Subscription Admin', 'Super Admin', 'Manage global subscription tiers'),
('PLAN_MANAGEMENT', 'Platform Plan Configurator', 'Super Admin', 'Configure plan limits and features'),
('FEATURE_FLAG_MANAGEMENT', 'Platform Feature Flags', 'Super Admin', 'Toggle global feature flags'),
('PLATFORM_ANALYTICS', 'Platform Cross-Tenant Analytics', 'Super Admin', 'View aggregate platform usage'),
('PLATFORM_AUDIT_LOGS', 'Platform Audit Logs', 'Super Admin', 'Inspect cross-tenant audit logs'),
('SYSTEM_MONITORING', 'Platform System Health', 'Super Admin', 'Monitor system infrastructure'),
('PUBLIC_BOOK_SEARCH', 'Public Book Search', 'Public', 'Guest book search'),
('PUBLIC_BOOK_VIEW', 'Public Book View', 'Public', 'Guest catalog view'),
('PUBLIC_CATEGORY_VIEW', 'Public Category View', 'Public', 'Guest category browsing'),
('PUBLIC_LIBRARY_INFO', 'Public Library Info', 'Public', 'Guest library hours and branch details')
ON CONFLICT (id) DO NOTHING;

-- SUPER_ADMIN
INSERT INTO role_permissions (role, permission_id) VALUES
('super_admin', 'TENANT_MANAGEMENT'), ('super_admin', 'SUBSCRIPTION_MANAGEMENT'), ('super_admin', 'PLAN_MANAGEMENT'), ('super_admin', 'FEATURE_FLAG_MANAGEMENT'), ('super_admin', 'PLATFORM_ANALYTICS'), ('super_admin', 'PLATFORM_AUDIT_LOGS'), ('super_admin', 'SYSTEM_MONITORING'), ('super_admin', 'SYSTEM_SETTINGS'), ('super_admin', 'AUDIT_LOG_VIEW'), ('super_admin', 'SUBSCRIPTION_VIEW'), ('super_admin', 'SUBSCRIPTION_MANAGE')
ON CONFLICT (role, permission_id) DO NOTHING;

-- TENANT_ADMIN
INSERT INTO role_permissions (role, permission_id) VALUES
('tenant_admin', 'BOOK_VIEW'), ('tenant_admin', 'BOOK_SEARCH'), ('tenant_admin', 'BOOK_CREATE'), ('tenant_admin', 'BOOK_UPDATE'), ('tenant_admin', 'BOOK_DELETE'), ('tenant_admin', 'BOOK_BULK_IMPORT'), ('tenant_admin', 'BOOK_BARCODE_SCAN'), ('tenant_admin', 'BOOK_RFID_SCAN'),
('tenant_admin', 'MEMBER_VIEW'), ('tenant_admin', 'MEMBER_CREATE'), ('tenant_admin', 'MEMBER_UPDATE'), ('tenant_admin', 'MEMBER_DELETE'), ('tenant_admin', 'MEMBERSHIP_MANAGE'), ('tenant_admin', 'MEMBER_WALLET_MANAGE'),
('tenant_admin', 'CIRCULATION_VIEW'), ('tenant_admin', 'BOOK_ISSUE'), ('tenant_admin', 'BOOK_RETURN'), ('tenant_admin', 'BOOK_RENEW'), ('tenant_admin', 'RESERVATION_MANAGE'), ('tenant_admin', 'RESERVATION_VIEW'),
('tenant_admin', 'FINE_VIEW'), ('tenant_admin', 'FINE_CONFIGURE'), ('tenant_admin', 'FINE_COLLECT'), ('tenant_admin', 'FINE_PARTIAL_PAYMENT'),
('tenant_admin', 'STAFF_VIEW'), ('tenant_admin', 'STAFF_CREATE'), ('tenant_admin', 'STAFF_UPDATE'), ('tenant_admin', 'STAFF_DELETE'), ('tenant_admin', 'STAFF_PERMISSION_MANAGE'),
('tenant_admin', 'REPORT_VIEW'), ('tenant_admin', 'REPORT_EXPORT'), ('tenant_admin', 'CUSTOM_REPORT_CREATE'),
('tenant_admin', 'BRANCH_VIEW'), ('tenant_admin', 'BRANCH_CREATE'), ('tenant_admin', 'BRANCH_UPDATE'), ('tenant_admin', 'BRANCH_DELETE'),
('tenant_admin', 'VENDOR_VIEW'), ('tenant_admin', 'VENDOR_MANAGE'), ('tenant_admin', 'PURCHASE_ORDER_MANAGE'), ('tenant_admin', 'BUDGET_MANAGE'),
('tenant_admin', 'DIGITAL_LIBRARY_VIEW'), ('tenant_admin', 'EBOOK_MANAGE'), ('tenant_admin', 'DRM_MANAGE'),
('tenant_admin', 'AI_INSIGHTS_VIEW'), ('tenant_admin', 'AI_RECOMMENDATIONS'), ('tenant_admin', 'AI_DEMAND_FORECAST'), ('tenant_admin', 'AI_DEAD_STOCK'), ('tenant_admin', 'READING_ANALYTICS'),
('tenant_admin', 'SUBSCRIPTION_VIEW'), ('tenant_admin', 'SUBSCRIPTION_MANAGE'), ('tenant_admin', 'TENANT_SETTINGS_VIEW'), ('tenant_admin', 'TENANT_SETTINGS_MANAGE'), ('tenant_admin', 'AUDIT_LOG_VIEW')
ON CONFLICT (role, permission_id) DO NOTHING;

-- LIBRARIAN
INSERT INTO role_permissions (role, permission_id) VALUES
('librarian', 'BOOK_VIEW'), ('librarian', 'BOOK_SEARCH'), ('librarian', 'BOOK_CREATE'), ('librarian', 'BOOK_UPDATE'), ('librarian', 'BOOK_BARCODE_SCAN'), ('librarian', 'BOOK_RFID_SCAN'),
('librarian', 'MEMBER_VIEW'), ('librarian', 'MEMBER_CREATE'), ('librarian', 'MEMBER_UPDATE'), ('librarian', 'MEMBER_WALLET_MANAGE'),
('librarian', 'CIRCULATION_VIEW'), ('librarian', 'BOOK_ISSUE'), ('librarian', 'BOOK_RETURN'), ('librarian', 'BOOK_RENEW'), ('librarian', 'RESERVATION_MANAGE'), ('librarian', 'RESERVATION_VIEW'),
('librarian', 'FINE_VIEW'), ('librarian', 'FINE_COLLECT'), ('librarian', 'FINE_PARTIAL_PAYMENT'),
('librarian', 'REPORT_VIEW'), ('librarian', 'REPORT_EXPORT'),
('librarian', 'BRANCH_VIEW'),
('librarian', 'VENDOR_VIEW'),
('librarian', 'DIGITAL_LIBRARY_VIEW'), ('librarian', 'EBOOK_MANAGE'),
('librarian', 'AI_INSIGHTS_VIEW'), ('librarian', 'AI_RECOMMENDATIONS')
ON CONFLICT (role, permission_id) DO NOTHING;

-- ASSISTANT_LIBRARIAN
INSERT INTO role_permissions (role, permission_id) VALUES
('assistant_librarian', 'BOOK_VIEW'), ('assistant_librarian', 'BOOK_SEARCH'), ('assistant_librarian', 'BOOK_BARCODE_SCAN'),
('assistant_librarian', 'MEMBER_VIEW'),
('assistant_librarian', 'CIRCULATION_VIEW'), ('assistant_librarian', 'BOOK_ISSUE'), ('assistant_librarian', 'BOOK_RETURN'), ('assistant_librarian', 'BOOK_RENEW'), ('assistant_librarian', 'RESERVATION_VIEW'),
('assistant_librarian', 'FINE_VIEW'),
('assistant_librarian', 'REPORT_VIEW'),
('assistant_librarian', 'BRANCH_VIEW')
ON CONFLICT (role, permission_id) DO NOTHING;

-- MEMBER
INSERT INTO role_permissions (role, permission_id) VALUES
('member', 'BOOK_VIEW'), ('member', 'BOOK_SEARCH'), ('member', 'BOOK_RESERVE'), ('member', 'BOOK_RENEW'),
('member', 'MY_PROFILE'), ('member', 'MY_BORROWED_BOOKS'), ('member', 'MY_BORROWING_HISTORY'), ('member', 'MY_FINE_VIEW'), ('member', 'MY_FINE_PAYMENT'), ('member', 'MY_WALLET'), ('member', 'MY_DIGITAL_ID'),
('member', 'DIGITAL_LIBRARY_VIEW'), ('member', 'AI_RECOMMENDATIONS')
ON CONFLICT (role, permission_id) DO NOTHING;

-- GUEST
INSERT INTO role_permissions (role, permission_id) VALUES
('guest', 'PUBLIC_BOOK_SEARCH'), ('guest', 'PUBLIC_BOOK_VIEW'), ('guest', 'PUBLIC_CATEGORY_VIEW'), ('guest', 'PUBLIC_LIBRARY_INFO')
ON CONFLICT (role, permission_id) DO NOTHING;

-- Seed Plan Feature Flags (Basic)
INSERT INTO plan_feature_flags (plan, feature_flag, is_enabled) VALUES
('basic', 'CORE_BOOK_MANAGEMENT', true), ('basic', 'MEMBER_MANAGEMENT', true), ('basic', 'CIRCULATION', true), ('basic', 'RESERVATIONS', true), ('basic', 'FINE_MANAGEMENT', true), ('basic', 'BASIC_REPORTS', true), ('basic', 'EMAIL_NOTIFICATIONS', true), ('basic', 'SINGLE_BRANCH', true), ('basic', 'BARCODE', true), ('basic', 'MULTI_BRANCH', false), ('basic', 'ERP', false), ('basic', 'PROCUREMENT', false), ('basic', 'VENDOR_MANAGEMENT', false), ('basic', 'PURCHASE_ORDERS', false), ('basic', 'BUDGET_MANAGEMENT', false), ('basic', 'DIGITAL_LIBRARY', false), ('basic', 'SMS', false), ('basic', 'WHATSAPP', false), ('basic', 'ADVANCED_REPORTS', false), ('basic', 'BRANCH_ANALYTICS', false), ('basic', 'AI_ENGINE', false), ('basic', 'AI_RECOMMENDATIONS', false), ('basic', 'AI_DEMAND_FORECAST', false), ('basic', 'AI_DEAD_STOCK', false), ('basic', 'READING_ANALYTICS', false), ('basic', 'RFID', false), ('basic', 'DRM', false), ('basic', 'CUSTOM_REPORT_BUILDER', false), ('basic', 'CUSTOM_REPORTS', false), ('basic', '2FA', false), ('basic', 'WHITE_LABEL', false), ('basic', 'WHITELABEL', false), ('basic', 'ADVANCED_ANALYTICS', false)
ON CONFLICT (plan, feature_flag) DO UPDATE SET is_enabled = EXCLUDED.is_enabled;

-- Seed Plan Feature Flags (Standard)
INSERT INTO plan_feature_flags (plan, feature_flag, is_enabled) VALUES
('standard', 'CORE_BOOK_MANAGEMENT', true), ('standard', 'MEMBER_MANAGEMENT', true), ('standard', 'CIRCULATION', true), ('standard', 'RESERVATIONS', true), ('standard', 'FINE_MANAGEMENT', true), ('standard', 'BASIC_REPORTS', true), ('standard', 'EMAIL_NOTIFICATIONS', true), ('standard', 'SINGLE_BRANCH', true), ('standard', 'BARCODE', true), ('standard', 'MULTI_BRANCH', true), ('standard', 'ERP', true), ('standard', 'PROCUREMENT', true), ('standard', 'VENDOR_MANAGEMENT', true), ('standard', 'PURCHASE_ORDERS', true), ('standard', 'BUDGET_MANAGEMENT', true), ('standard', 'DIGITAL_LIBRARY', true), ('standard', 'SMS', true), ('standard', 'WHATSAPP', true), ('standard', 'ADVANCED_REPORTS', true), ('standard', 'BRANCH_ANALYTICS', true), ('standard', 'AI_ENGINE', false), ('standard', 'AI_RECOMMENDATIONS', false), ('standard', 'AI_DEMAND_FORECAST', false), ('standard', 'AI_DEAD_STOCK', false), ('standard', 'READING_ANALYTICS', false), ('standard', 'RFID', false), ('standard', 'DRM', false), ('standard', 'CUSTOM_REPORT_BUILDER', false), ('standard', 'CUSTOM_REPORTS', false), ('standard', '2FA', false), ('standard', 'WHITE_LABEL', false), ('standard', 'WHITELABEL', false), ('standard', 'ADVANCED_ANALYTICS', false)
ON CONFLICT (plan, feature_flag) DO UPDATE SET is_enabled = EXCLUDED.is_enabled;

-- Seed Plan Feature Flags (Premium)
INSERT INTO plan_feature_flags (plan, feature_flag, is_enabled) VALUES
('premium', 'CORE_BOOK_MANAGEMENT', true), ('premium', 'MEMBER_MANAGEMENT', true), ('premium', 'CIRCULATION', true), ('premium', 'RESERVATIONS', true), ('premium', 'FINE_MANAGEMENT', true), ('premium', 'BASIC_REPORTS', true), ('premium', 'EMAIL_NOTIFICATIONS', true), ('premium', 'SINGLE_BRANCH', true), ('premium', 'BARCODE', true), ('premium', 'MULTI_BRANCH', true), ('premium', 'ERP', true), ('premium', 'PROCUREMENT', true), ('premium', 'VENDOR_MANAGEMENT', true), ('premium', 'PURCHASE_ORDERS', true), ('premium', 'BUDGET_MANAGEMENT', true), ('premium', 'DIGITAL_LIBRARY', true), ('premium', 'SMS', true), ('premium', 'WHATSAPP', true), ('premium', 'ADVANCED_REPORTS', true), ('premium', 'BRANCH_ANALYTICS', true), ('premium', 'AI_ENGINE', true), ('premium', 'AI_RECOMMENDATIONS', true), ('premium', 'AI_DEMAND_FORECAST', true), ('premium', 'AI_DEAD_STOCK', true), ('premium', 'READING_ANALYTICS', true), ('premium', 'RFID', true), ('premium', 'DRM', true), ('premium', 'CUSTOM_REPORT_BUILDER', true), ('premium', 'CUSTOM_REPORTS', true), ('premium', '2FA', true), ('premium', 'WHITE_LABEL', true), ('premium', 'WHITELABEL', true), ('premium', 'ADVANCED_ANALYTICS', true)
ON CONFLICT (plan, feature_flag) DO UPDATE SET is_enabled = EXCLUDED.is_enabled;


-- 4. Racks & Shelves Hierarchy
CREATE TABLE rack_locations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    floor VARCHAR(50) NOT NULL,
    rack_number VARCHAR(50) NOT NULL,
    shelf_number VARCHAR(50) NOT NULL,
    category_zone VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Book Metadata & Catalog
CREATE TABLE books (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    isbn VARCHAR(20) NOT NULL,
    title VARCHAR(255) NOT NULL,
    subtitle VARCHAR(255),
    author VARCHAR(255) NOT NULL,
    publisher VARCHAR(255),
    publish_year INT,
    edition VARCHAR(50),
    language VARCHAR(50) DEFAULT 'English',
    category VARCHAR(100),
    subject VARCHAR(150),
    description TEXT,
    cover_image_url TEXT,
    pages INT,
    price DECIMAL(10, 2) DEFAULT 0.00,
    tags TEXT[],
    is_digital BOOLEAN DEFAULT FALSE,
    pdf_asset_url TEXT,
    drm_protected BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. Book Physical Copies (Barcodes & RFID)
CREATE TABLE book_copies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    rack_location_id UUID REFERENCES rack_locations(id) ON DELETE SET NULL,
    barcode VARCHAR(100) NOT NULL,
    rfid_tag_id VARCHAR(100),
    copy_number INT DEFAULT 1,
    acquisition_date DATE DEFAULT CURRENT_DATE,
    purchase_price DECIMAL(10, 2) DEFAULT 0.00,
    condition VARCHAR(20) DEFAULT 'new' CHECK (condition IN ('new', 'good', 'damaged', 'lost')),
    status VARCHAR(20) DEFAULT 'available' CHECK (status IN ('available', 'issued', 'reserved', 'in_repair', 'lost', 'damaged', 'withdrawn')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_tenant_barcode UNIQUE (tenant_id, barcode)
);

CREATE INDEX IF NOT EXISTS idx_books_tenant_isbn ON books(tenant_id, isbn);
CREATE INDEX IF NOT EXISTS idx_book_copies_tenant_barcode ON book_copies(tenant_id, barcode);
CREATE INDEX IF NOT EXISTS idx_book_copies_tenant_book ON book_copies(tenant_id, book_id);
CREATE INDEX IF NOT EXISTS idx_book_copies_tenant_status ON book_copies(tenant_id, status);

-- 8. Circulation (Issues, Returns, Due Dates)
CREATE TABLE circulation_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    copy_id UUID NOT NULL REFERENCES book_copies(id) ON DELETE CASCADE,
    member_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    issued_by UUID NOT NULL REFERENCES users(id),
    issued_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    due_date DATE NOT NULL,
    returned_at TIMESTAMP WITH TIME ZONE,
    returned_to UUID REFERENCES users(id),
    fine_amount DECIMAL(10, 2) DEFAULT 0.00,
    fine_paid DECIMAL(10, 2) DEFAULT 0.00,
    status VARCHAR(20) DEFAULT 'issued' CHECK (status IN ('issued', 'returned', 'overdue', 'lost'))
);

CREATE TABLE IF NOT EXISTS circulation_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  circulation_id UUID REFERENCES circulation_records(id) ON DELETE SET NULL,
  actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
  event_type VARCHAR(20) NOT NULL CHECK (event_type IN ('issue','return','renew','fine_payment')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reservations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'ready', 'fulfilled', 'cancelled', 'expired')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  fulfilled_at TIMESTAMP WITH TIME ZONE
);

-- 9. Notification Log
CREATE TABLE notification_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    channel VARCHAR(20) NOT NULL CHECK (channel IN ('email', 'sms', 'whatsapp', 'push')),
    subject VARCHAR(255),
    message TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'sent' CHECK (status IN ('queued', 'sent', 'failed', 'read')),
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 10. ERP & Procurement
CREATE TABLE erp_vendors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    contact_person VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(50),
    address TEXT,
    rating DECIMAL(3, 2) DEFAULT 5.0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE purchase_orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    vendor_id UUID NOT NULL REFERENCES erp_vendors(id) ON DELETE CASCADE,
    po_number VARCHAR(100) NOT NULL,
    items_description TEXT,
    total_amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(30) DEFAULT 'draft' CHECK (status IN ('draft', 'pending_approval', 'approved', 'fulfilled', 'cancelled')),
    requested_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 11. Security Audit Trails
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(100) NOT NULL,
    resource_id VARCHAR(255),
    details JSONB,
    ip_address VARCHAR(50),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Multi-tenant indexes
CREATE INDEX idx_books_tenant ON books(tenant_id);
CREATE INDEX IF NOT EXISTS idx_book_copies_tenant_barcode ON book_copies(tenant_id, barcode);
CREATE INDEX idx_circulation_tenant_member ON circulation_records(tenant_id, member_id);
CREATE INDEX idx_circulation_due ON circulation_records(due_date, status);
CREATE INDEX idx_audit_tenant_time ON audit_logs(tenant_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_books_tenant_category ON books(tenant_id, category);
CREATE INDEX IF NOT EXISTS idx_copies_tenant_status ON book_copies(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_circulation_tenant_issued ON circulation_records(tenant_id, issued_at DESC);
CREATE INDEX IF NOT EXISTS idx_circulation_tenant_returned ON circulation_records(tenant_id, returned_at DESC);
CREATE INDEX IF NOT EXISTS idx_circulation_tenant_due_open ON circulation_records(tenant_id, due_date) WHERE status IN ('issued', 'overdue');
CREATE INDEX IF NOT EXISTS idx_reservations_tenant_status ON reservations(tenant_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_circulation_events_tenant_time ON circulation_events(tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_books_tenant_active ON books(tenant_id, is_active);
CREATE INDEX IF NOT EXISTS idx_branches_tenant_active ON branches(tenant_id, is_active);
CREATE INDEX IF NOT EXISTS idx_users_tenant_active ON users(tenant_id, is_active);

-- 12. Service-Specific Personal Integrations
CREATE TABLE IF NOT EXISTS tenant_integrations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('whatsapp', 'sms', 'email', 'payment', 'ai', 'webhook')),
    provider VARCHAR(50) NOT NULL,
    endpoint_url TEXT,
    config JSONB NOT NULL DEFAULT '{}'::jsonb,
    encrypted_credentials TEXT,
    masked_preview JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    status VARCHAR(30) NOT NULL DEFAULT 'untested',
    last_tested_at TIMESTAMP WITH TIME ZONE,
    last_test_result JSONB,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tenant_integrations_tenant ON tenant_integrations(tenant_id);
CREATE INDEX IF NOT EXISTS idx_tenant_integrations_type ON tenant_integrations(tenant_id, type);
CREATE INDEX IF NOT EXISTS idx_tenant_integrations_status ON tenant_integrations(tenant_id, is_enabled);

