-- Migration 018: Expand reservations table status CHECK constraint to support 'approved' and 'ready' statuses

ALTER TABLE reservations DROP CONSTRAINT IF EXISTS reservations_status_check;
ALTER TABLE reservations ADD CONSTRAINT reservations_status_check CHECK (status IN ('pending', 'approved', 'ready', 'fulfilled', 'cancelled', 'expired'));
