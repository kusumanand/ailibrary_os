-- Migration 015: Guest Management Enterprise Schema & Constraints
-- PostgreSQL Multi-Tenant Extensions for Guests, Visits, Requests, and Enquiries

-- 1. Extend guest_visitors table
ALTER TABLE guest_visitors ADD COLUMN IF NOT EXISTS membership_status VARCHAR(20) DEFAULT 'non_member';
ALTER TABLE guest_visitors ADD COLUMN IF NOT EXISTS converted_member_id UUID REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE guest_visitors ADD COLUMN IF NOT EXISTS last_visit_at TIMESTAMPTZ;
ALTER TABLE guest_visitors ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP;

-- Expand guest_visitors status check
ALTER TABLE guest_visitors DROP CONSTRAINT IF EXISTS guest_visitors_status_check;
ALTER TABLE guest_visitors ADD CONSTRAINT guest_visitors_status_check
  CHECK (status IN ('new', 'pending', 'approved', 'scheduled', 'currently_inside', 'checked_out', 'blocked', 'archived', 'active', 'expired', 'cancelled', 'converted'));

-- Expand guest_visitors guest_type check
ALTER TABLE guest_visitors DROP CONSTRAINT IF EXISTS guest_visitors_guest_type_check;
ALTER TABLE guest_visitors ADD CONSTRAINT guest_visitors_guest_type_check
  CHECK (guest_type IN ('general', 'researcher', 'alumni', 'external_student', 'faculty_visitor', 'institutional', 'event_visitor', 'student', 'visitor', 'parent', 'individual', 'other'));

-- 2. Extend guest_visits table
ALTER TABLE guest_visits ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES branches(id) ON DELETE SET NULL;
ALTER TABLE guest_visits ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'checked_in';
ALTER TABLE guest_visits ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP;

-- 3. Extend guest_requests table
ALTER TABLE guest_requests ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES branches(id) ON DELETE SET NULL;
ALTER TABLE guest_requests ADD COLUMN IF NOT EXISTS subject VARCHAR(255);
ALTER TABLE guest_requests ADD COLUMN IF NOT EXISTS priority VARCHAR(20) DEFAULT 'normal';
ALTER TABLE guest_requests ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE guest_requests ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMPTZ;
ALTER TABLE guest_requests ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP;

-- Expand guest_requests request_type check
ALTER TABLE guest_requests DROP CONSTRAINT IF EXISTS guest_requests_request_type_check;
ALTER TABLE guest_requests ADD CONSTRAINT guest_requests_request_type_check
  CHECK (request_type IN ('visit_pass', 'reading_room_access', 'research_consultation', 'event_participation', 'membership', 'library_visit', 'event', 'book_enquiry', 'facility', 'general'));

-- Expand guest_requests status check
ALTER TABLE guest_requests DROP CONSTRAINT IF EXISTS guest_requests_status_check;
ALTER TABLE guest_requests ADD CONSTRAINT guest_requests_status_check
  CHECK (status IN ('new', 'pending', 'under_review', 'approved', 'rejected', 'completed', 'active', 'cancelled'));

-- 4. Create guest_enquiries table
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

-- Check constraints for guest_enquiries
ALTER TABLE guest_enquiries DROP CONSTRAINT IF EXISTS guest_enquiries_status_check;
ALTER TABLE guest_enquiries ADD CONSTRAINT guest_enquiries_status_check
  CHECK (status IN ('new', 'assigned', 'in_progress', 'resolved', 'closed'));

ALTER TABLE guest_enquiries DROP CONSTRAINT IF EXISTS guest_enquiries_priority_check;
ALTER TABLE guest_enquiries ADD CONSTRAINT guest_enquiries_priority_check
  CHECK (priority IN ('low', 'normal', 'high', 'urgent'));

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

-- Map permissions to roles
INSERT INTO role_permissions (role, permission_id)
SELECT 'tenant_admin', p.id FROM permissions p WHERE p.domain = 'Guest Management'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role, permission_id)
SELECT 'super_admin', p.id FROM permissions p WHERE p.domain = 'Guest Management'
ON CONFLICT DO NOTHING;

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
