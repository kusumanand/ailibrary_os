-- Migration Script: DRM Digital Library Enhancements

-- 1. Digital Books Asset Table
CREATE TABLE IF NOT EXISTS digital_books (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    book_id UUID REFERENCES books(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    author VARCHAR(255) NOT NULL,
    isbn VARCHAR(50),
    category VARCHAR(100) DEFAULT 'General',
    description TEXT,
    cover_image_url TEXT,
    file_url TEXT NOT NULL,
    file_format VARCHAR(20) DEFAULT 'pdf' CHECK (file_format IN ('pdf', 'epub', 'audio', 'video')),
    file_size_bytes BIGINT DEFAULT 5242880,
    license_type VARCHAR(50) DEFAULT 'concurrent' CHECK (license_type IN ('single_user', 'concurrent', 'fixed_duration', 'permanent', 'subscription')),
    max_seats INT DEFAULT 5,
    lease_hours INT DEFAULT 24,
    allow_download BOOLEAN DEFAULT false,
    allow_print BOOLEAN DEFAULT false,
    allow_copy BOOLEAN DEFAULT false,
    watermark_enabled BOOLEAN DEFAULT true,
    watermark_text VARCHAR(255) DEFAULT 'DRM PROTECTED DIGITAL ASSET',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Digital Licenses Allocation Table
CREATE TABLE IF NOT EXISTS digital_licenses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    digital_book_id UUID NOT NULL REFERENCES digital_books(id) ON DELETE CASCADE,
    license_code VARCHAR(100) UNIQUE NOT NULL,
    total_seats INT DEFAULT 5,
    active_seats INT DEFAULT 0,
    valid_from TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'expired', 'suspended', 'revoked')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Digital Active Reader Sessions Table
CREATE TABLE IF NOT EXISTS digital_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    digital_book_id UUID NOT NULL REFERENCES digital_books(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(100) UNIQUE NOT NULL,
    current_page INT DEFAULT 1,
    reading_percent INT DEFAULT 0,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'expired', 'ended', 'revoked')),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    last_heartbeat TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Digital Reading Bookmarks Table
CREATE TABLE IF NOT EXISTS digital_reading_bookmarks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    digital_book_id UUID NOT NULL REFERENCES digital_books(id) ON DELETE CASCADE,
    page_number INT NOT NULL,
    note TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Create High Performance Indexes
CREATE INDEX IF NOT EXISTS idx_digital_books_tenant ON digital_books(tenant_id);
CREATE INDEX IF NOT EXISTS idx_digital_licenses_tenant ON digital_licenses(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_digital_sessions_tenant ON digital_sessions(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_digital_sessions_book_user ON digital_sessions(tenant_id, digital_book_id, user_id);
