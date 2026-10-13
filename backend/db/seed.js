// Demo Seed Script for Phase 2: RBAC + Subscription Plans + Feature Flags
// Creates tables/migrations, populates permissions & feature flags,
// and inserts demo users across all roles and subscription plans.
//
// Run with: node backend/db/seed.js

require('dotenv').config({ path: __dirname + '/../.env' });
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const pool = require('./pool');

const DEMO_PASSWORD = 'Demo@12345';

async function seed() {
  const enableDemo = process.env.ENABLE_DEMO_ACCOUNTS === 'true';
  if (process.env.NODE_ENV === 'production' && !enableDemo) {
    console.log('⚠️ Demo account creation disabled in production (ENABLE_DEMO_ACCOUNTS=false)');
    return;
  }

  const client = await pool.connect();
  try {
    try {
      await client.query(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
    } catch (sErr) {
      if (sErr.code !== '42P07') throw sErr;
    }
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_phase1.sql'), 'utf8'));
    const migrationSql = fs.readFileSync(path.join(__dirname, 'migrations_phase2.sql'), 'utf8');
    await client.query(migrationSql);
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_erp.sql'), 'utf8'));
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_phase3.sql'), 'utf8'));
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_phase4.sql'), 'utf8'));
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_phase5.sql'), 'utf8'));
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_phase6.sql'), 'utf8'));
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_phase7.sql'), 'utf8'));
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_phase7_guest.sql'), 'utf8'));
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_phase8_enterprise.sql'), 'utf8'));
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_phase9_full_operating_system.sql'), 'utf8'));
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_phase10_guest_management.sql'), 'utf8'));
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_shelves.sql'), 'utf8'));
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_kiosk.sql'), 'utf8'));
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_members.sql'), 'utf8'));
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_staff.sql'), 'utf8'));
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_branches.sql'), 'utf8'));
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_digital.sql'), 'utf8'));
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_digital_enhancements.sql'), 'utf8'));
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_digital_hardening.sql'), 'utf8'));
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_analytics.sql'), 'utf8'));
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_reports.sql'), 'utf8'));
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_notifications.sql'), 'utf8'));
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_security.sql'), 'utf8'));
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_settings.sql'), 'utf8'));
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_budget.sql'), 'utf8'));
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_member_portal.sql'), 'utf8'));
    await client.query(fs.readFileSync(path.join(__dirname, 'migrations_member_recommendation.sql'), 'utf8'));

    // Apply all numbered migrations in db/migrations/
    const migrationsDir = path.join(__dirname, 'migrations');
    if (fs.existsSync(migrationsDir)) {
      const numFiles = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();
      for (const file of numFiles) {
        await client.query(fs.readFileSync(path.join(migrationsDir, file), 'utf8'));
      }
    }

    console.log('✅ Migrations applied successfully.');
    await client.query('BEGIN');

    // ─────────────────────────────────────────────────────────────────────────
    // 1. Platform Super Admin (no tenant — tenant_id = NULL)
    // ─────────────────────────────────────────────────────────────────────────
    const superAdminHash = await bcrypt.hash(DEMO_PASSWORD, 10);
    await client.query(
      `INSERT INTO users (tenant_id, email, password_hash, full_name, role)
       VALUES (NULL, 'super_admin@demo-library.com', $1, 'Platform Super Admin', 'super_admin')
       ON CONFLICT (tenant_id, email) DO UPDATE SET role = 'super_admin'`,
      [superAdminHash]
    );

    // ─────────────────────────────────────────────────────────────────────────
    // 2. Demo Tenants (Basic / Standard / Premium) with all Roles
    // ─────────────────────────────────────────────────────────────────────────
    const tenants = [
      {
        name: 'Demo Library Basic',
        subdomain: 'demo-basic',
        tier: 'basic',
        maxBranches: 1,
        users: [
          { email: 'admin.basic@demo-library.com', role: 'tenant_admin', fullName: 'Basic Library Admin' },
          { email: 'librarian.basic@demo-library.com', role: 'librarian', fullName: 'Basic Librarian' },
          { email: 'assistant.basic@demo-library.com', role: 'assistant_librarian', fullName: 'Basic Assistant Librarian' },
          { email: 'member.basic@demo-library.com', role: 'member', fullName: 'Basic Member' },
          { email: 'guest.basic@demo-library.com', role: 'guest', fullName: 'Basic Guest User' }
        ]
      },
      {
        name: 'Demo Library Standard',
        subdomain: 'demo-standard',
        tier: 'standard',
        maxBranches: 5,
        users: [
          { email: 'admin.standard@demo-library.com', role: 'tenant_admin', fullName: 'Standard Library Admin' },
          { email: 'librarian@demo-library.com', role: 'librarian', fullName: 'Standard Librarian' },
          { email: 'assistant@demo-library.com', role: 'assistant_librarian', fullName: 'Standard Assistant Librarian' },
          { email: 'member@demo-library.com', role: 'member', fullName: 'Standard Member' },
          { email: 'guest@demo-library.com', role: 'guest', fullName: 'Standard Guest User' }
        ]
      },
      {
        name: 'Demo Library Premium',
        subdomain: 'demo-premium',
        tier: 'premium',
        maxBranches: 999,
        users: [
          { email: 'admin.premium@demo-library.com', role: 'tenant_admin', fullName: 'Premium Library Admin' },
          { email: 'librarian.premium@demo-library.com', role: 'librarian', fullName: 'Premium Librarian' },
          { email: 'assistant.premium@demo-library.com', role: 'assistant_librarian', fullName: 'Premium Assistant Librarian' },
          { email: 'member.premium@demo-library.com', role: 'member', fullName: 'Premium Member' },
          { email: 'guest.premium@demo-library.com', role: 'guest', fullName: 'Premium Guest User' }
        ]
      }
    ];

    for (const tenant of tenants) {
      const tenantResult = await client.query(
        `INSERT INTO tenants (name, subdomain, subscription_tier, max_branches)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (subdomain) DO UPDATE SET subscription_tier = EXCLUDED.subscription_tier
         RETURNING id`,
        [tenant.name, tenant.subdomain, tenant.tier, tenant.maxBranches]
      );

      let tenantId;
      if (tenantResult.rows.length > 0) {
        tenantId = tenantResult.rows[0].id;
      } else {
        const existing = await client.query(`SELECT id FROM tenants WHERE subdomain = $1`, [tenant.subdomain]);
        tenantId = existing.rows[0].id;
      }

      // 1. Seed Main Branch
      const mainResult = await client.query(
        `INSERT INTO branches (tenant_id, name, code, address, is_active)
         VALUES ($1, 'Main Branch', 'MAIN', 'Central Campus Main Library', true)
         ON CONFLICT (tenant_id, code) DO UPDATE SET name = 'Main Branch', is_active = true
         RETURNING id`,
        [tenantId]
      );
      const mainBranchId = mainResult.rows[0]?.id || (await client.query(`SELECT id FROM branches WHERE tenant_id = $1 AND code = 'MAIN'`, [tenantId])).rows[0].id;

      // 2. Seed Semi Branch
      const semiResult = await client.query(
        `INSERT INTO branches (tenant_id, name, code, address, is_active)
         VALUES ($1, 'Semi Branch', 'SEMI', 'North Campus Semi Branch Annex', true)
         ON CONFLICT (tenant_id, code) DO UPDATE SET name = 'Semi Branch', is_active = true
         RETURNING id`,
        [tenantId]
      );
      const semiBranchId = semiResult.rows[0]?.id || (await client.query(`SELECT id FROM branches WHERE tenant_id = $1 AND code = 'SEMI'`, [tenantId])).rows[0].id;

      for (const user of tenant.users) {
        const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
        const assignedBranchId = user.role === 'assistant_librarian' ? semiBranchId : mainBranchId;
        await client.query(
          `INSERT INTO users (tenant_id, branch_id, email, password_hash, full_name, role, is_active)
           VALUES ($1, $2, $3, $4, $5, $6, true)
           ON CONFLICT (tenant_id, email) DO UPDATE SET is_active = true, branch_id = $2, password_hash = EXCLUDED.password_hash, role = EXCLUDED.role, full_name = EXCLUDED.full_name`,
          [tenantId, assignedBranchId, user.email, passwordHash, user.fullName, user.role]
        );
      }

      // Seed Membership Plans for Tenant
      const plans = [
        { name: 'Basic Membership', maxBooks: 3, maxDays: 14, fee: 0.00, fine: 1.00 },
        { name: 'Standard Membership', maxBooks: 7, maxDays: 21, fee: 9.99, fine: 0.50 },
        { name: 'Premium Scholar', maxBooks: 15, maxDays: 30, fee: 19.99, fine: 0.25 }
      ];
      for (const p of plans) {
        await client.query(
          `INSERT INTO membership_plans (tenant_id, name, max_books_allowed, max_borrow_days, fine_per_day, monthly_fee)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (tenant_id, name) DO NOTHING`,
          [tenantId, p.name, p.maxBooks, p.maxDays, p.fine, p.fee]
        );
      }

      // Seed Public Events for Tenant
      const events = [
        {
          title: 'Annual Library Science & AI Expo 2026',
          description: 'Join leading researchers and technologists as we explore the future of automated cataloging, semantic discovery, and AI in modern libraries.',
          date: '2026-09-15',
          time: '10:00 AM - 04:00 PM',
          location: 'Main Auditorium / Online Stream',
          organizer: 'Digital Innovation Board',
          category: 'Conference'
        },
        {
          title: 'Python for Data Analysis Workshop',
          description: 'Hands-on beginner workshop introducing pandas, numpy, and Jupyter notebooks for research data analysis.',
          date: '2026-09-22',
          time: '02:00 PM - 05:00 PM',
          location: 'Computer Lab 2B',
          organizer: 'Staff Learning Circle',
          category: 'Workshop'
        },
        {
          title: 'Community Weekend Reading Club',
          description: 'Monthly book review and discussion forum focusing on contemporary science fiction and technology essays.',
          date: '2026-10-05',
          time: '11:00 AM - 01:00 PM',
          location: 'Reading Hall A',
          organizer: 'Reader Committee',
          category: 'Community'
        }
      ];
      for (const ev of events) {
        await client.query(
          `INSERT INTO events (tenant_id, branch_id, title, description, event_date, event_time, location, organizer, category, is_public)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, true)
           ON CONFLICT DO NOTHING`,
          [tenantId, mainBranchId, ev.title, ev.description, ev.date, ev.time, ev.location, ev.organizer, ev.category]
        );
      }

      // Seed Public Announcements for Tenant
      const announcements = [
        {
          title: 'Extended Operating Hours for Examination Season',
          content: 'The central reading rooms and digital research labs will remain open until 11:00 PM on weekdays throughout the upcoming examination period.',
          category: 'Schedule Update',
          isImportant: true
        },
        {
          title: 'New E-Book & DRM Audio Resource Collection Added',
          content: 'Over 500 new technical titles, AI reference manuals, and audiobooks are now available for active members in our Digital Library collection.',
          category: 'Collection Release',
          isImportant: false
        },
        {
          title: 'System Maintenance Window Scheduled',
          content: 'Scheduled database optimization will occur on Sunday at 02:00 AM. Public web access and circulation kiosks will experience a brief 10-minute pause.',
          category: 'Maintenance',
          isImportant: true
        }
      ];
      for (const ann of announcements) {
        await client.query(
          `INSERT INTO announcements (tenant_id, title, content, category, is_important, is_public)
           VALUES ($1, $2, $3, $4, $5, true)
           ON CONFLICT DO NOTHING`,
          [tenantId, ann.title, ann.content, ann.category, ann.isImportant]
        );
      }

      // Seed Public FAQs for Tenant
      const faqs = [
        {
          category: 'Membership',
          question: 'How do I become a registered library member?',
          answer: 'You can register online by clicking the "Register / Become a Member" button on our portal, selecting your desired membership tier, and completing identity verification.',
          order: 1
        },
        {
          category: 'Borrowing',
          question: 'How many books can I borrow at a single time?',
          answer: 'Borrowing limits depend on your membership plan: Basic allows up to 3 books, Standard allows 7 books, and Premium Scholar allows up to 15 concurrent physical books.',
          order: 2
        },
        {
          category: 'Library Timings',
          question: 'What are the general public opening hours?',
          answer: 'Our main reading rooms are open Monday through Saturday from 08:00 AM to 09:00 PM, and Sundays from 10:00 AM to 05:00 PM.',
          order: 3
        },
        {
          category: 'Digital Resources',
          question: 'Can Guests access DRM e-books and digital assets?',
          answer: 'Guests can search public book metadata and summaries. Full digital reading and file downloading require an active member login.',
          order: 4
        }
      ];
      for (const f of faqs) {
        await client.query(
          `INSERT INTO faqs (tenant_id, category, question, answer, display_order, is_public)
           VALUES ($1, $2, $3, $4, $5, true)
           ON CONFLICT DO NOTHING`,
          [tenantId, f.category, f.question, f.answer, f.order]
        );
      }
    }

    await client.query('COMMIT');
    console.log('✅ Seed complete:');
    console.log('   - Schema & Migrations applied');
    console.log('   - Permissions & Feature Flags seeded');
    console.log('   - 1 platform super admin');
    console.log('   - 3 demo tenants (basic / standard / premium)');
    console.log('   - All 6 roles seeded across tenants');
    console.log('');
    console.log('Demo logins (all password: Demo@12345):');
    console.log('──────────────────────────────────────────────────────');
    console.log('Super Admin     → super_admin@demo-library.com');
    console.log('Basic Admin     → admin.basic@demo-library.com');
    console.log('Standard Admin  → admin.standard@demo-library.com');
    console.log('Premium Admin   → admin.premium@demo-library.com');
    console.log('Librarian       → librarian@demo-library.com');
    console.log('Assistant       → assistant@demo-library.com');
    console.log('Member          → member@demo-library.com');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Seed error:', err);
    process.exit(1);
  } finally {
    client.release();
  }
}

seed().finally(() => pool.end());
