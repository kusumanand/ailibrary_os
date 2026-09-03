-- Phase 7 Migration: Tenant Book Catalog & Barcode Management
-- Adds metadata fields to books & book_copies tables

ALTER TABLE books ADD COLUMN IF NOT EXISTS subtitle VARCHAR(255);
ALTER TABLE books ADD COLUMN IF NOT EXISTS edition VARCHAR(50);
ALTER TABLE books ADD COLUMN IF NOT EXISTS language VARCHAR(50) DEFAULT 'English';
ALTER TABLE books ADD COLUMN IF NOT EXISTS subject VARCHAR(150);
ALTER TABLE books ADD COLUMN IF NOT EXISTS pages INT;
ALTER TABLE books ADD COLUMN IF NOT EXISTS price DECIMAL(10, 2) DEFAULT 0.00;
ALTER TABLE books ADD COLUMN IF NOT EXISTS tags TEXT[];

ALTER TABLE book_copies ADD COLUMN IF NOT EXISTS copy_number INT DEFAULT 1;
ALTER TABLE book_copies ADD COLUMN IF NOT EXISTS acquisition_date DATE DEFAULT CURRENT_DATE;
ALTER TABLE book_copies ADD COLUMN IF NOT EXISTS purchase_price DECIMAL(10, 2) DEFAULT 0.00;

ALTER TABLE book_copies DROP CONSTRAINT IF EXISTS book_copies_status_check;
ALTER TABLE book_copies ADD CONSTRAINT book_copies_status_check CHECK (status IN ('available', 'issued', 'reserved', 'in_repair', 'lost', 'damaged', 'withdrawn'));

CREATE INDEX IF NOT EXISTS idx_books_tenant_isbn ON books(tenant_id, isbn);
CREATE INDEX IF NOT EXISTS idx_book_copies_tenant_barcode ON book_copies(tenant_id, barcode);
CREATE INDEX IF NOT EXISTS idx_book_copies_tenant_book ON book_copies(tenant_id, book_id);
CREATE INDEX IF NOT EXISTS idx_book_copies_tenant_status ON book_copies(tenant_id, status);
