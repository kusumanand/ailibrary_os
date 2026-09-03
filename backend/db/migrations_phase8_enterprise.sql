-- Phase 8 Migration: Enterprise Media Cataloguing, Research Workspace & Operating Hours
-- PostgreSQL Multi-Tenant Schema Extensions

-- 1. Extend books table with media resource classification metadata
ALTER TABLE books
  ADD COLUMN IF NOT EXISTS resource_type VARCHAR(50) DEFAULT 'physical_book',
  ADD COLUMN IF NOT EXISTS edition VARCHAR(50),
  ADD COLUMN IF NOT EXISTS language VARCHAR(50) DEFAULT 'English',
  ADD COLUMN IF NOT EXISTS subject_heading VARCHAR(255),
  ADD COLUMN IF NOT EXISTS call_number VARCHAR(100),
  ADD COLUMN IF NOT EXISTS doi VARCHAR(100);

-- 2. Library Operating Hours Table
CREATE TABLE IF NOT EXISTS library_operating_hours (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    branch_id UUID REFERENCES branches(id) ON DELETE CASCADE,
    day_of_week VARCHAR(20) NOT NULL,
    open_time VARCHAR(20) DEFAULT '08:00 AM',
    close_time VARCHAR(20) DEFAULT '08:00 PM',
    is_closed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_tenant_branch_day UNIQUE (tenant_id, branch_id, day_of_week)
);

-- 3. Library Holidays Schedule Table
CREATE TABLE IF NOT EXISTS library_holidays (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    branch_id UUID REFERENCES branches(id) ON DELETE CASCADE,
    holiday_date DATE NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Member Reading Goals Tracker Table
CREATE TABLE IF NOT EXISTS member_reading_goals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    year INT NOT NULL,
    target_books INT DEFAULT 12,
    books_read INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_user_year_goal UNIQUE (user_id, year)
);

-- 5. Digital Bookmarks & Reading Progress Table
CREATE TABLE IF NOT EXISTS digital_bookmarks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    page_number INT DEFAULT 1,
    progress_pct DECIMAL(5, 2) DEFAULT 0.00,
    note TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Multi-tenant Indexes
CREATE INDEX IF NOT EXISTS idx_books_resource_type ON books(tenant_id, resource_type);
CREATE INDEX IF NOT EXISTS idx_books_doi ON books(tenant_id, doi);
CREATE INDEX IF NOT EXISTS idx_digital_bookmarks_user ON digital_bookmarks(tenant_id, user_id, book_id);
CREATE INDEX IF NOT EXISTS idx_operating_hours_tenant ON library_operating_hours(tenant_id);

-- Register Phase 8 Permissions
INSERT INTO permissions (id, name, domain, description) VALUES
('RESEARCH_WORKSPACE_VIEW', 'View Research & Citations', 'Research', 'Access citation generator and bibliography manager'),
('CITATION_GENERATE', 'Generate Bibliographic Citations', 'Research', 'Export APA, MLA, Chicago, Harvard, BibTeX citations'),
('OPERATING_HOURS_MANAGE', 'Manage Operating Hours', 'Administration', 'Configure library open hours and holiday calendars')
ON CONFLICT (id) DO NOTHING;

INSERT INTO role_permissions (role, permission_id) VALUES
('super_admin', 'RESEARCH_WORKSPACE_VIEW'), ('super_admin', 'CITATION_GENERATE'), ('super_admin', 'OPERATING_HOURS_MANAGE'),
('tenant_admin', 'RESEARCH_WORKSPACE_VIEW'), ('tenant_admin', 'CITATION_GENERATE'), ('tenant_admin', 'OPERATING_HOURS_MANAGE'),
('librarian', 'RESEARCH_WORKSPACE_VIEW'), ('librarian', 'CITATION_GENERATE'),
('assistant_librarian', 'RESEARCH_WORKSPACE_VIEW'),
('member', 'RESEARCH_WORKSPACE_VIEW'), ('member', 'CITATION_GENERATE')
ON CONFLICT (role, permission_id) DO NOTHING;
