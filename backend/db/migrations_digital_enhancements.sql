-- Migration Script: DRM Digital Library Enhancements (Progress, Bookmarks, Notes, Highlights)

-- 1. Digital Reading Progress Table (Persistent per User & Book)
CREATE TABLE IF NOT EXISTS digital_reading_progress (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    digital_book_id UUID NOT NULL REFERENCES digital_books(id) ON DELETE CASCADE,
    last_page INT DEFAULT 1,
    total_pages INT DEFAULT 320,
    reading_percent INT DEFAULT 0,
    reading_duration_seconds INT DEFAULT 0,
    completed BOOLEAN DEFAULT false,
    last_read_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(tenant_id, user_id, digital_book_id)
);

-- 2. Digital Bookmarks Table (User-isolated)
CREATE TABLE IF NOT EXISTS digital_reading_bookmarks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    digital_book_id UUID NOT NULL REFERENCES digital_books(id) ON DELETE CASCADE,
    page_number INT NOT NULL,
    title VARCHAR(255),
    note TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Digital Notes Table (User-isolated annotations)
CREATE TABLE IF NOT EXISTS digital_notes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    digital_book_id UUID NOT NULL REFERENCES digital_books(id) ON DELETE CASCADE,
    page_number INT NOT NULL,
    note_text TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Digital Highlights Table (User-isolated text snippets)
CREATE TABLE IF NOT EXISTS digital_highlights (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    digital_book_id UUID NOT NULL REFERENCES digital_books(id) ON DELETE CASCADE,
    page_number INT NOT NULL,
    highlighted_text TEXT NOT NULL,
    color VARCHAR(20) DEFAULT 'yellow',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Performance and Multi-Tenant Indexes
CREATE INDEX IF NOT EXISTS idx_digital_progress_user ON digital_reading_progress(tenant_id, user_id, last_read_at DESC);
CREATE INDEX IF NOT EXISTS idx_digital_bookmarks_user ON digital_reading_bookmarks(tenant_id, user_id, digital_book_id);
CREATE INDEX IF NOT EXISTS idx_digital_notes_user ON digital_notes(tenant_id, user_id, digital_book_id, page_number);
CREATE INDEX IF NOT EXISTS idx_digital_highlights_user ON digital_highlights(tenant_id, user_id, digital_book_id, page_number);
