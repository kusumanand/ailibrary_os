-- Seed data for local development
-- Creates one tenant and one tenant_admin user you can log in with.
--
-- Login credentials for this seed user:
--   email:    admin@centrally.edu
--   password: Admin@123
--
-- The password below is a bcrypt hash of "Admin@123" — never store plaintext passwords.

INSERT INTO tenants (id, name, subdomain, subscription_tier, max_branches, max_books)
VALUES (
  '11111111-1111-1111-1111-111111111111',
  'Centrally University Library',
  'centrally',
  'premium',
  10,
  50000
)
ON CONFLICT (subdomain) DO NOTHING;

-- Default branch — required because book_copies.branch_id is NOT NULL.
-- The mock frontend never modeled branches explicitly, so we create one
-- "Main Branch" per tenant to anchor real book copies to.
INSERT INTO branches (id, tenant_id, name, code, address)
VALUES (
  '33333333-3333-3333-3333-333333333333',
  '11111111-1111-1111-1111-111111111111',
  'Main Branch',
  'MAIN',
  'Default branch (auto-created for local dev)'
)
ON CONFLICT (tenant_id, code) DO NOTHING;

INSERT INTO users (id, tenant_id, email, password_hash, full_name, role)
VALUES (
  '22222222-2222-2222-2222-222222222222',
  '11111111-1111-1111-1111-111111111111',
  'admin@centrally.edu',
  '$2b$10$GlYUqUhXFYKqwQKWIzdAw.k1OmBaezx.lmahlhZxf4C4Fgbd/IXH6',
  'Dr. Sarah Jenkins',
  'tenant_admin'
)
ON CONFLICT (tenant_id, email) DO NOTHING;

-- Default membership plan — the mock UI shows a "membershipPlan" badge and
-- borrow limits per member, but the schema had no seeded plans to assign.
INSERT INTO membership_plans (id, tenant_id, name, max_books_allowed, max_borrow_days, fine_per_day, monthly_fee)
VALUES (
  '44444444-4444-4444-4444-444444444444',
  '11111111-1111-1111-1111-111111111111',
  'Standard',
  5,
  14,
  2.00,
  0.00
)
ON CONFLICT DO NOTHING;

-- Default ERP vendor — needed so purchase orders can be created against something.
INSERT INTO erp_vendors (id, tenant_id, name, contact_person, email, phone, rating)
VALUES (
  '55555555-5555-5555-5555-555555555555',
  '11111111-1111-1111-1111-111111111111',
  'Global Academic Press Ltd.',
  'Priya Nair',
  'sales@globalacademicpress.example',
  '+91-98765-43210',
  4.8
)
ON CONFLICT DO NOTHING;
