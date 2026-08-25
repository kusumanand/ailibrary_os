-- Phase 7 Migration: Guest Module (Events, Announcements, FAQs, Inquiries)
-- PostgreSQL Multi-Tenant Schema Extensions

-- 1. Events & Workshops Table
CREATE TABLE IF NOT EXISTS events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    branch_id UUID REFERENCES branches(id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    event_date DATE NOT NULL,
    event_time VARCHAR(50) NOT NULL,
    location VARCHAR(255) NOT NULL,
    organizer VARCHAR(255) NOT NULL,
    category VARCHAR(100) DEFAULT 'General',
    is_public BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Announcements & Notices Table
CREATE TABLE IF NOT EXISTS announcements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    category VARCHAR(100) DEFAULT 'General',
    is_important BOOLEAN DEFAULT FALSE,
    is_public BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. FAQs & Help Center Table
CREATE TABLE IF NOT EXISTS faqs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    category VARCHAR(100) NOT NULL,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    display_order INT DEFAULT 1,
    is_public BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Public Contact Inquiries Table
CREATE TABLE IF NOT EXISTS inquiries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    subject VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(30) DEFAULT 'new' CHECK (status IN ('new', 'in_review', 'resolved')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for guest multi-tenant queries
CREATE INDEX IF NOT EXISTS idx_events_tenant_public ON events(tenant_id, is_public, event_date ASC);
CREATE INDEX IF NOT EXISTS idx_announcements_tenant_public ON announcements(tenant_id, is_public, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_faqs_tenant_public ON faqs(tenant_id, is_public, display_order ASC);
CREATE INDEX IF NOT EXISTS idx_inquiries_tenant ON inquiries(tenant_id, created_at DESC);

-- Extended Permissions for Guest Role
INSERT INTO permissions (id, name, domain, description) VALUES
('PUBLIC_EVENT_VIEW', 'View Public Events', 'Public', 'Guest view of library events and workshops'),
('PUBLIC_ANNOUNCEMENT_VIEW', 'View Public Announcements', 'Public', 'Guest view of library announcements'),
('PUBLIC_BRANCH_VIEW', 'View Branch Directory', 'Public', 'Guest view of library branch locations and facilities'),
('PUBLIC_MEMBERSHIP_VIEW', 'View Membership Plans', 'Public', 'Guest view of library membership plans'),
('PUBLIC_FAQ_VIEW', 'View Help Center & FAQs', 'Public', 'Guest view of FAQs'),
('PUBLIC_INQUIRY_CREATE', 'Submit Public Inquiry', 'Public', 'Guest contact inquiry submission'),
('AI_PUBLIC_SEARCH', 'AI Natural Language Catalog Search', 'Public', 'AI-assisted catalog discovery'),
('AI_PUBLIC_ASSISTANT', 'AI Guest Assistant', 'Public', 'AI assistant for public library Q&A')
ON CONFLICT (id) DO NOTHING;

INSERT INTO role_permissions (role, permission_id) VALUES
('guest', 'PUBLIC_EVENT_VIEW'),
('guest', 'PUBLIC_ANNOUNCEMENT_VIEW'),
('guest', 'PUBLIC_BRANCH_VIEW'),
('guest', 'PUBLIC_MEMBERSHIP_VIEW'),
('guest', 'PUBLIC_FAQ_VIEW'),
('guest', 'PUBLIC_INQUIRY_CREATE'),
('guest', 'AI_PUBLIC_SEARCH'),
('guest', 'AI_PUBLIC_ASSISTANT')
ON CONFLICT (role, permission_id) DO NOTHING;
