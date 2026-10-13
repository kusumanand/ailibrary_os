-- Migration 021: Guest & Library Events Extension
-- PostgreSQL Multi-Tenant Schema for Library Events & Guest Registrations

CREATE TABLE IF NOT EXISTS guest_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  branch_id UUID REFERENCES branches(id) ON DELETE SET NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  event_type VARCHAR(50) DEFAULT 'workshop',
  location VARCHAR(255),
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  capacity INT DEFAULT 50,
  registered_count INT DEFAULT 0,
  status VARCHAR(30) DEFAULT 'upcoming',
  is_public BOOLEAN DEFAULT true,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Constraint for status
ALTER TABLE guest_events DROP CONSTRAINT IF EXISTS guest_events_status_check;
ALTER TABLE guest_events ADD CONSTRAINT guest_events_status_check
  CHECK (status IN ('upcoming', 'ongoing', 'completed', 'cancelled', 'active'));

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_guest_events_tenant ON guest_events(tenant_id);
CREATE INDEX IF NOT EXISTS idx_guest_events_branch ON guest_events(tenant_id, branch_id);
CREATE INDEX IF NOT EXISTS idx_guest_events_status ON guest_events(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_guest_events_start ON guest_events(tenant_id, start_time);

-- Add GUEST_EVENT permissions if not present
INSERT INTO permissions (id, name, domain, description)
VALUES
  ('GUEST_EVENT_VIEW', 'View Guest Events', 'Guest Management', 'View guest workshop and event registrations'),
  ('GUEST_EVENT_MANAGE', 'Manage Guest Events', 'Guest Management', 'Create, update, and manage library events for guests')
ON CONFLICT (id) DO NOTHING;

INSERT INTO role_permissions (role, permission_id)
SELECT 'tenant_admin', p.id FROM permissions p WHERE p.id IN ('GUEST_EVENT_VIEW', 'GUEST_EVENT_MANAGE')
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role, permission_id)
SELECT 'super_admin', p.id FROM permissions p WHERE p.id IN ('GUEST_EVENT_VIEW', 'GUEST_EVENT_MANAGE')
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role, permission_id) VALUES
  ('librarian', 'GUEST_EVENT_VIEW'),
  ('librarian', 'GUEST_EVENT_MANAGE'),
  ('assistant_librarian', 'GUEST_EVENT_VIEW'),
  ('assistant_librarian', 'GUEST_EVENT_MANAGE')
ON CONFLICT DO NOTHING;
