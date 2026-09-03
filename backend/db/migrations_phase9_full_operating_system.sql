-- Phase 9 Migration: Full Operating System (Security, FTS, AI Assistant, Community & Academic Affiliations)
-- PostgreSQL Multi-Tenant Schema Extensions

-- 1. Extend books table with extended cataloguing fields
ALTER TABLE books
  ADD COLUMN IF NOT EXISTS issn VARCHAR(50),
  ADD COLUMN IF NOT EXISTS edition VARCHAR(50),
  ADD COLUMN IF NOT EXISTS language VARCHAR(50) DEFAULT 'English',
  ADD COLUMN IF NOT EXISTS subject VARCHAR(255),
  ADD COLUMN IF NOT EXISTS keywords TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb;

-- 2. Extend users table with academic affiliation
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS academic_affiliation VARCHAR(50) DEFAULT 'student'
  CHECK (academic_affiliation IN ('student', 'faculty', 'researcher', 'external_member'));

-- 3. Search History & Saved Searches
CREATE TABLE IF NOT EXISTS search_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    query TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS saved_searches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    query TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Resource Reviews & Community Ratings
CREATE TABLE IF NOT EXISTS resource_reviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    rating INT CHECK (rating >= 1 AND rating <= 5),
    review_text TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Ask-a-Librarian Support Tickets
CREATE TABLE IF NOT EXISTS librarian_inquiries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subject VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(30) DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'resolved')),
    response TEXT,
    assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Full-Text Search Indexes
CREATE INDEX IF NOT EXISTS idx_books_fts ON books USING gin(to_tsvector('english', title || ' ' || author || ' ' || COALESCE(category, '') || ' ' || COALESCE(description, '')));
CREATE INDEX IF NOT EXISTS idx_search_history_user ON search_history(tenant_id, user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_saved_searches_user ON saved_searches(tenant_id, user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_book ON resource_reviews(tenant_id, book_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_tenant_status ON librarian_inquiries(tenant_id, status);

-- Register Phase 9 Permissions
INSERT INTO permissions (id, name, domain, description) VALUES
('AI_ASSISTANT_USE', 'Use AI Knowledge Assistant', 'AI', 'Interactive resource Q&A, summaries, and flashcard quizzes'),
('SEARCH_ADVANCED', 'Advanced Full-Text Search', 'Search', 'Boolean queries, filters, saved searches, and discovery'),
('COMMUNITY_VIEW', 'Access Community Hub', 'Community', 'View resource reviews, ratings, and discussion spaces'),
('INQUIRY_MANAGE', 'Manage Librarian Tickets', 'Support', 'Respond to Ask-a-Librarian member inquiries')
ON CONFLICT (id) DO NOTHING;

INSERT INTO role_permissions (role, permission_id) VALUES
('super_admin', 'AI_ASSISTANT_USE'), ('super_admin', 'SEARCH_ADVANCED'), ('super_admin', 'COMMUNITY_VIEW'), ('super_admin', 'INQUIRY_MANAGE'),
('tenant_admin', 'AI_ASSISTANT_USE'), ('tenant_admin', 'SEARCH_ADVANCED'), ('tenant_admin', 'COMMUNITY_VIEW'), ('tenant_admin', 'INQUIRY_MANAGE'),
('librarian', 'AI_ASSISTANT_USE'), ('librarian', 'SEARCH_ADVANCED'), ('librarian', 'COMMUNITY_VIEW'), ('librarian', 'INQUIRY_MANAGE'),
('assistant_librarian', 'AI_ASSISTANT_USE'), ('assistant_librarian', 'SEARCH_ADVANCED'), ('assistant_librarian', 'COMMUNITY_VIEW'),
('member', 'AI_ASSISTANT_USE'), ('member', 'SEARCH_ADVANCED'), ('member', 'COMMUNITY_VIEW')
ON CONFLICT (role, permission_id) DO NOTHING;
