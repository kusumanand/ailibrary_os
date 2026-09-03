-- ==============================================================================
-- AI LIBRARY OS — GUEST MANAGEMENT ENTERPRISE MIGRATION
-- ==============================================================================

-- 1. Extend guest_visitors
ALTER TABLE guest_visitors ADD COLUMN IF NOT EXISTS membership_status VARCHAR(20) DEFAULT 'non_member';
ALTER TABLE guest_visitors ADD COLUMN IF NOT EXISTS converted_member_id UUID REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE guest_visitors ADD COLUMN IF NOT EXISTS last_visit_at TIMESTAMPTZ;
ALTER TABLE guest_visitors ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP;

-- 2. Extend guest_visits
ALTER TABLE guest_visits ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES branches(id) ON DELETE SET NULL;
ALTER TABLE guest_visits ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'checked_in';
ALTER TABLE guest_visits ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP;

-- 3. Extend guest_requests
ALTER TABLE guest_requests ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES branches(id) ON DELETE SET NULL;
ALTER TABLE guest_requests ADD COLUMN IF NOT EXISTS subject VARCHAR(255);
ALTER TABLE guest_requests ADD COLUMN IF NOT EXISTS priority VARCHAR(20) DEFAULT 'normal';
ALTER TABLE guest_requests ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE guest_requests ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMPTZ;
ALTER TABLE guest_requests ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP;

-- 4. Create guest_enquiries
CREATE TABLE IF NOT EXISTS guest_enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  guest_id UUID REFERENCES guest_visitors(id) ON DELETE SET NULL,
  branch_id UUID REFERENCES branches(id) ON DELETE SET NULL,
  guest_name VARCHAR(255),
  guest_email VARCHAR(255),
  guest_phone VARCHAR(50),
  category VARCHAR(50) DEFAULT 'general',
  subject VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
  priority VARCHAR(20) DEFAULT 'normal',
  status VARCHAR(20) DEFAULT 'new',
  response TEXT,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_guest_visitors_tenant ON guest_visitors(tenant_id);
CREATE INDEX IF NOT EXISTS idx_guest_visitors_branch ON guest_visitors(tenant_id, branch_id);
CREATE INDEX IF NOT EXISTS idx_guest_visitors_status ON guest_visitors(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_guest_visits_tenant ON guest_visits(tenant_id);
CREATE INDEX IF NOT EXISTS idx_guest_visits_guest ON guest_visits(tenant_id, guest_id);
CREATE INDEX IF NOT EXISTS idx_guest_requests_tenant ON guest_requests(tenant_id);
CREATE INDEX IF NOT EXISTS idx_guest_requests_status ON guest_requests(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_guest_enquiries_tenant ON guest_enquiries(tenant_id);
CREATE INDEX IF NOT EXISTS idx_guest_enquiries_status ON guest_enquiries(tenant_id, status);

-- 5. Seed Granular Permissions for Guest Management
INSERT INTO permissions (id, name, domain, description)
VALUES
  ('GUEST_VIEW', 'View Guests', 'Guest Management', 'View guest directory and profiles'),
  ('GUEST_CREATE', 'Register Guest', 'Guest Management', 'Register new guests and walk-in visitors'),
  ('GUEST_UPDATE', 'Edit Guest', 'Guest Management', 'Update guest profile information'),
  ('GUEST_BLOCK', 'Block/Unblock Guest', 'Guest Management', 'Block or unblock visitor access'),
  ('GUEST_ARCHIVE', 'Archive Guest', 'Guest Management', 'Archive guest records'),
  ('GUEST_CONVERT_MEMBER', 'Convert Guest to Member', 'Guest Management', 'Convert a guest into a registered member'),
  ('GUEST_VISIT_VIEW', 'View Guest Visits', 'Guest Management', 'View visit history and active check-ins'),
  ('GUEST_VISIT_CREATE', 'Check-In Guest', 'Guest Management', 'Process guest check-in'),
  ('GUEST_VISIT_UPDATE', 'Check-Out Guest', 'Guest Management', 'Process guest check-out'),
  ('GUEST_REQUEST_VIEW', 'View Guest Requests', 'Guest Management', 'View incoming guest requests'),
  ('GUEST_REQUEST_MANAGE', 'Manage Guest Requests', 'Guest Management', 'Approve, reject, and process guest requests'),
  ('GUEST_ENQUIRY_VIEW', 'View Guest Enquiries', 'Guest Management', 'View guest inquiries and feedback'),
  ('GUEST_ENQUIRY_MANAGE', 'Manage Guest Enquiries', 'Guest Management', 'Respond to and resolve guest inquiries'),
  ('GUEST_EVENT_VIEW', 'View Guest Events', 'Guest Management', 'View guest workshop and event registrations'),
  ('GUEST_EVENT_MANAGE', 'Manage Guest Events', 'Guest Management', 'Register guests for library events'),
  ('GUEST_REPORT_VIEW', 'View Guest Reports', 'Guest Management', 'View guest traffic and conversion analytics'),
  ('GUEST_EXPORT', 'Export Guest Data', 'Guest Management', 'Export guest lists to CSV/Excel'),
  ('GUEST_ACTIVITY_VIEW', 'View Guest Activity', 'Guest Management', 'View guest audit trail and visit timeline'),
  ('GUEST_NOTES_MANAGE', 'Manage Guest Notes', 'Guest Management', 'Add internal notes to guest records'),
  ('GUEST_COMMUNICATION_SEND', 'Send Guest Notification', 'Guest Management', 'Send email/SMS notices to guests')
ON CONFLICT (id) DO NOTHING;

-- Map to Roles
INSERT INTO role_permissions (role, permission_id)
SELECT 'tenant_admin', p.id FROM permissions p WHERE p.domain = 'Guest Management'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role, permission_id)
SELECT 'super_admin', p.id FROM permissions p WHERE p.domain = 'Guest Management'
ON CONFLICT DO NOTHING;

-- Librarian gets operational permissions
INSERT INTO role_permissions (role, permission_id) VALUES
  ('librarian', 'GUEST_VIEW'),
  ('librarian', 'GUEST_CREATE'),
  ('librarian', 'GUEST_UPDATE'),
  ('librarian', 'GUEST_CONVERT_MEMBER'),
  ('librarian', 'GUEST_VISIT_VIEW'),
  ('librarian', 'GUEST_VISIT_CREATE'),
  ('librarian', 'GUEST_VISIT_UPDATE'),
  ('librarian', 'GUEST_REQUEST_VIEW'),
  ('librarian', 'GUEST_REQUEST_MANAGE'),
  ('librarian', 'GUEST_ENQUIRY_VIEW'),
  ('librarian', 'GUEST_ENQUIRY_MANAGE'),
  ('librarian', 'GUEST_EVENT_VIEW'),
  ('librarian', 'GUEST_EVENT_MANAGE'),
  ('librarian', 'GUEST_REPORT_VIEW'),
  ('librarian', 'GUEST_ACTIVITY_VIEW'),
  ('librarian', 'GUEST_NOTES_MANAGE'),
  ('librarian', 'GUEST_COMMUNICATION_SEND')
ON CONFLICT DO NOTHING;

-- Assistant Librarian gets restricted desk permissions
INSERT INTO role_permissions (role, permission_id) VALUES
  ('assistant_librarian', 'GUEST_VIEW'),
  ('assistant_librarian', 'GUEST_CREATE'),
  ('assistant_librarian', 'GUEST_VISIT_VIEW'),
  ('assistant_librarian', 'GUEST_VISIT_CREATE'),
  ('assistant_librarian', 'GUEST_VISIT_UPDATE'),
  ('assistant_librarian', 'GUEST_REQUEST_VIEW'),
  ('assistant_librarian', 'GUEST_REQUEST_MANAGE'),
  ('assistant_librarian', 'GUEST_ENQUIRY_VIEW'),
  ('assistant_librarian', 'GUEST_ENQUIRY_MANAGE')
ON CONFLICT DO NOTHING;
