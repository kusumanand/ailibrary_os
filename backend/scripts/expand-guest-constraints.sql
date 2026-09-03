-- ==============================================================================
-- AI LIBRARY OS — GUEST MANAGEMENT CHECK CONSTRAINT EXPANSIONS
-- ==============================================================================

-- 1. Expand guest_visitors status check
ALTER TABLE guest_visitors DROP CONSTRAINT IF EXISTS guest_visitors_status_check;
ALTER TABLE guest_visitors ADD CONSTRAINT guest_visitors_status_check
  CHECK (status IN ('new', 'pending', 'approved', 'scheduled', 'currently_inside', 'checked_out', 'blocked', 'archived', 'active', 'expired', 'cancelled', 'converted'));

-- 2. Expand guest_visitors guest_type check
ALTER TABLE guest_visitors DROP CONSTRAINT IF EXISTS guest_visitors_guest_type_check;
ALTER TABLE guest_visitors ADD CONSTRAINT guest_visitors_guest_type_check
  CHECK (guest_type IN ('general', 'researcher', 'alumni', 'external_student', 'faculty_visitor', 'institutional', 'event_visitor', 'student', 'visitor', 'parent', 'individual', 'other'));

-- 3. Expand guest_requests request_type check
ALTER TABLE guest_requests DROP CONSTRAINT IF EXISTS guest_requests_request_type_check;
ALTER TABLE guest_requests ADD CONSTRAINT guest_requests_request_type_check
  CHECK (request_type IN ('visit_pass', 'reading_room_access', 'research_consultation', 'event_participation', 'membership', 'library_visit', 'event', 'book_enquiry', 'facility', 'general'));

-- 4. Expand guest_requests status check
ALTER TABLE guest_requests DROP CONSTRAINT IF EXISTS guest_requests_status_check;
ALTER TABLE guest_requests ADD CONSTRAINT guest_requests_status_check
  CHECK (status IN ('new', 'pending', 'under_review', 'approved', 'rejected', 'completed', 'active', 'cancelled'));

-- 5. Check constraints for guest_enquiries
ALTER TABLE guest_enquiries DROP CONSTRAINT IF EXISTS guest_enquiries_status_check;
ALTER TABLE guest_enquiries ADD CONSTRAINT guest_enquiries_status_check
  CHECK (status IN ('new', 'assigned', 'in_progress', 'resolved', 'closed'));

ALTER TABLE guest_enquiries DROP CONSTRAINT IF EXISTS guest_enquiries_priority_check;
ALTER TABLE guest_enquiries ADD CONSTRAINT guest_enquiries_priority_check
  CHECK (priority IN ('low', 'normal', 'high', 'urgent'));
