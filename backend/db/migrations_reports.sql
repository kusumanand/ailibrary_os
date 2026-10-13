-- Migration Script: Reports & Analytics Cleanup
-- Dropped legacy saved_reports and scheduled_reports tables
DROP TABLE IF EXISTS scheduled_reports CASCADE;
DROP TABLE IF EXISTS saved_reports CASCADE;

