-- Migration: add items_description to purchase_orders (frontend shows a
-- free-text item summary that the original schema had no column for).
ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS items_description TEXT;
