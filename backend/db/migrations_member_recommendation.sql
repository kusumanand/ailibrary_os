-- Migration: Support book_recommendation category in support_tickets
ALTER TABLE support_tickets DROP CONSTRAINT IF EXISTS support_tickets_category_check;
ALTER TABLE support_tickets ADD CONSTRAINT support_tickets_category_check 
  CHECK (category IN ('general', 'loan_issue', 'lost_book', 'damaged_book', 'fine_dispute', 'digital_drm', 'membership_card', 'book_recommendation'));
