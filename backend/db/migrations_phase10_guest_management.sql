-- Phase 10 Migration: Guest & Visitor Management System
-- PostgreSQL Multi-Tenant Schema Extensions

-- 1. Guest Visitors Table
CREATE TABLE IF NOT EXISTS guest_visitors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    branch_id UUID REFERENCES branches(id) ON DELETE SET NULL,
    guest_code VARCHAR(50) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(50),
    guest_type VARCHAR(50) DEFAULT 'general' CHECK (guest_type IN ('general', 'researcher', 'alumni', 'external_student', 'faculty_visitor', 'institutional', 'event_visitor')),
    institution VARCHAR(255),
    purpose_of_visit TEXT NOT NULL,
    permitted_areas TEXT[] DEFAULT '{"reading_room"}'::text[],
    identification_type VARCHAR(50) DEFAULT 'government_id',
    identification_number VARCHAR(100),
    status VARCHAR(30) DEFAULT 'scheduled' CHECK (status IN ('pending', 'approved', 'scheduled', 'currently_inside', 'checked_out', 'expired', 'cancelled')),
    valid_from TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    valid_until TIMESTAMP WITH TIME ZONE DEFAULT (CURRENT_TIMESTAMP + INTERVAL '1 day'),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Guest Visits History Log Table
CREATE TABLE IF NOT EXISTS guest_visits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    guest_id UUID NOT NULL REFERENCES guest_visitors(id) ON DELETE CASCADE,
    check_in_time TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    check_out_time TIMESTAMP WITH TIME ZONE,
    duration_minutes INT DEFAULT 0,
    purpose TEXT,
    host_staff_id UUID REFERENCES users(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Guest Requests Table
CREATE TABLE IF NOT EXISTS guest_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    guest_id UUID REFERENCES guest_visitors(id) ON DELETE CASCADE,
    guest_name VARCHAR(255) NOT NULL,
    guest_email VARCHAR(255) NOT NULL,
    request_type VARCHAR(50) DEFAULT 'visit_pass' CHECK (request_type IN ('visit_pass', 'reading_room_access', 'research_consultation', 'event_participation')),
    details TEXT NOT NULL,
    status VARCHAR(30) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'active', 'rejected')),
    response_notes TEXT,
    handled_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for high performance querying
CREATE INDEX IF NOT EXISTS idx_guest_visitors_tenant_status ON guest_visitors(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_guest_visitors_code ON guest_visitors(tenant_id, guest_code);
CREATE INDEX IF NOT EXISTS idx_guest_visits_guest ON guest_visits(tenant_id, guest_id);
CREATE INDEX IF NOT EXISTS idx_guest_requests_status ON guest_requests(tenant_id, status);

-- Register GUEST_MANAGE Permission
INSERT INTO permissions (id, name, domain, description) VALUES
('GUEST_MANAGE', 'Manage Guest & Visitor Operations', 'Operations', 'Register visitors, handle check-in/out, generate guest passes, process requests')
ON CONFLICT (id) DO NOTHING;

INSERT INTO role_permissions (role, permission_id) VALUES
('super_admin', 'GUEST_MANAGE'),
('tenant_admin', 'GUEST_MANAGE'),
('librarian', 'GUEST_MANAGE'),
('assistant_librarian', 'GUEST_MANAGE')
ON CONFLICT (role, permission_id) DO NOTHING;
