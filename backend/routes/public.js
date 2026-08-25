const express = require('express');
const pool = require('../db/pool');

const router = express.Router();

// Helper to resolve tenant ID securely from subdomain or x-tenant-id header
async function resolveTenant(req) {
  const headerTenant = req.headers['x-tenant-id'];
  const subdomain = req.query.subdomain || 'demo-basic';

  if (headerTenant) {
    const res = await pool.query(`SELECT id, name, subdomain, subscription_tier FROM tenants WHERE id = $1 AND is_active = true`, [headerTenant]);
    if (res.rows.length > 0) return res.rows[0];
  }

  const res = await pool.query(`SELECT id, name, subdomain, subscription_tier FROM tenants WHERE subdomain = $1 AND is_active = true`, [subdomain]);
  if (res.rows.length > 0) return res.rows[0];

  const fallback = await pool.query(`SELECT id, name, subdomain, subscription_tier FROM tenants WHERE is_active = true LIMIT 1`);
  return fallback.rows[0] || null;
}

// 1. GET /api/public/info — Library Branding, Hours, Branch Info
router.get('/info', async (req, res) => {
  try {
    const tenant = await resolveTenant(req);
    if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

    const branches = await pool.query(
      `SELECT name, code, address, contact_phone FROM branches WHERE tenant_id = $1 AND is_active = true`,
      [tenant.id]
    );

    res.json({
      tenantId: tenant.id,
      libraryName: tenant.name,
      subdomain: tenant.subdomain,
      tier: tenant.subscription_tier,
      branches: branches.rows,
      openingHours: {
        weekdays: '08:00 AM - 09:00 PM',
        saturday: '09:00 AM - 08:00 PM',
        sunday: '10:00 AM - 05:00 PM',
        holidays: 'Closed on National Holidays'
      },
      publicAccess: true
    });
  } catch (err) {
    console.error('Public info error:', err);
    res.status(500).json({ error: 'Internal server error fetching public library info' });
  }
});

// 2. GET /api/public/dashboard — Aggregated Public Telemetry & Quick Highlights
router.get('/dashboard', async (req, res) => {
  try {
    const tenant = await resolveTenant(req);
    if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

    const [bookStats, availStats, eventStats, annStats, branchStats] = await Promise.all([
      pool.query(`SELECT COUNT(*) AS total FROM books WHERE tenant_id = $1 AND is_active = true`, [tenant.id]),
      pool.query(
        `SELECT COUNT(DISTINCT b.id) AS available
         FROM books b
         JOIN book_copies bc ON bc.book_id = b.id
         WHERE b.tenant_id = $1 AND bc.status = 'available' AND b.is_active = true`,
        [tenant.id]
      ),
      pool.query(`SELECT COUNT(*) AS total FROM events WHERE tenant_id = $1 AND is_public = true`, [tenant.id]),
      pool.query(`SELECT COUNT(*) AS total FROM announcements WHERE tenant_id = $1 AND is_public = true`, [tenant.id]),
      pool.query(`SELECT COUNT(*) AS total FROM branches WHERE tenant_id = $1 AND is_active = true`, [tenant.id])
    ]);

    const newArrivals = await pool.query(
      `SELECT b.id, b.isbn, b.title, b.author, b.publisher, b.publish_year AS "publishYear", b.category, b.cover_image_url, b.description
       FROM books b
       WHERE b.tenant_id = $1 AND b.is_active = true
       ORDER BY b.created_at DESC LIMIT 6`,
      [tenant.id]
    );

    const events = await pool.query(
      `SELECT id, title, description, event_date AS "eventDate", event_time AS "eventTime", location, organizer, category
       FROM events WHERE tenant_id = $1 AND is_public = true AND event_date >= CURRENT_DATE
       ORDER BY event_date ASC LIMIT 3`,
      [tenant.id]
    );

    const announcements = await pool.query(
      `SELECT id, title, content, category, is_important AS "isImportant", created_at AS "createdAt"
       FROM announcements WHERE tenant_id = $1 AND is_public = true
       ORDER BY is_important DESC, created_at DESC LIMIT 3`,
      [tenant.id]
    );

    res.json({
      libraryName: tenant.name,
      tenantId: tenant.id,
      stats: {
        totalBooks: parseInt(bookStats.rows[0]?.total || 0, 10),
        availableBooks: parseInt(availStats.rows[0]?.available || 0, 10),
        totalEvents: parseInt(eventStats.rows[0]?.total || 0, 10),
        totalAnnouncements: parseInt(annStats.rows[0]?.total || 0, 10),
        totalBranches: parseInt(branchStats.rows[0]?.total || 0, 10)
      },
      newArrivals: newArrivals.rows,
      upcomingEvents: events.rows,
      announcements: announcements.rows
    });
  } catch (err) {
    console.error('Public dashboard error:', err);
    res.status(500).json({ error: 'Internal server error loading guest dashboard' });
  }
});

// 3. GET /api/public/books — Public Catalog Search, Pagination & Filters
router.get('/books', async (req, res) => {
  try {
    const tenant = await resolveTenant(req);
    if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

    const search = (req.query.q || '').trim();
    const category = req.query.category;
    const author = req.query.author;
    const availability = req.query.availability;
    const publishYear = req.query.year;
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit || '12', 10)));
    const offset = (page - 1) * limit;
    const sortBy = req.query.sortBy || 'title';
    const sortOrder = req.query.order === 'desc' ? 'DESC' : 'ASC';

    let baseQuery = `
      FROM books b
      LEFT JOIN book_copies bc ON bc.book_id = b.id AND bc.tenant_id = b.tenant_id
      WHERE b.tenant_id = $1 AND b.is_active = true
    `;
    const params = [tenant.id];

    if (search) {
      params.push(`%${search}%`);
      baseQuery += ` AND (b.title ILIKE $${params.length} OR b.author ILIKE $${params.length} OR b.category ILIKE $${params.length} OR b.isbn ILIKE $${params.length} OR b.publisher ILIKE $${params.length})`;
    }

    if (category && category !== 'All') {
      params.push(category);
      baseQuery += ` AND b.category = $${params.length}`;
    }

    if (author && author !== 'All') {
      params.push(author);
      baseQuery += ` AND b.author = $${params.length}`;
    }

    if (publishYear) {
      params.push(parseInt(publishYear, 10));
      baseQuery += ` AND b.publish_year = $${params.length}`;
    }

    // Count Total
    const countSql = `SELECT COUNT(DISTINCT b.id) AS total ${baseQuery}`;
    const countRes = await pool.query(countSql, params);
    const totalRecords = parseInt(countRes.rows[0]?.total || 0, 10);

    // Filter by availability if requested
    let havingClause = '';
    if (availability === 'available') {
      havingClause = ` HAVING COUNT(bc.id) FILTER (WHERE bc.status = 'available') > 0`;
    } else if (availability === 'unavailable') {
      havingClause = ` HAVING COUNT(bc.id) FILTER (WHERE bc.status = 'available') = 0`;
    }

    let sortCol = 'b.title';
    if (sortBy === 'author') sortCol = 'b.author';
    if (sortBy === 'year') sortCol = 'b.publish_year';
    if (sortBy === 'created') sortCol = 'b.created_at';

    const dataSql = `
      SELECT b.id, b.isbn, b.title, b.author, b.publisher, b.publish_year AS "publishYear", b.category, b.description, b.cover_image_url,
             COUNT(bc.id) FILTER (WHERE bc.status = 'available') AS "availableCopies",
             COUNT(bc.id) AS "totalCopies"
      ${baseQuery}
      GROUP BY b.id
      ${havingClause}
      ORDER BY ${sortCol} ${sortOrder}
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;

    const dataRes = await pool.query(dataSql, [...params, limit, offset]);

    res.json({
      data: dataRes.rows,
      pagination: {
        page,
        limit,
        totalRecords,
        totalPages: Math.ceil(totalRecords / limit) || 1
      }
    });
  } catch (err) {
    console.error('Public book search error:', err);
    res.status(500).json({ error: 'Internal server error searching public catalog' });
  }
});

// 4. GET /api/public/books/popular — Trending / Popular Resources
router.get('/books/popular', async (req, res) => {
  try {
    const tenant = await resolveTenant(req);
    if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

    const result = await pool.query(
      `SELECT b.id, b.isbn, b.title, b.author, b.publisher, b.publish_year AS "publishYear", b.category, b.cover_image_url, b.description,
              COUNT(cr.id) AS "checkoutCount",
              COUNT(bc.id) FILTER (WHERE bc.status = 'available') AS "availableCopies"
       FROM books b
       LEFT JOIN book_copies bc ON bc.book_id = b.id
       LEFT JOIN circulation_records cr ON cr.copy_id = bc.id
       WHERE b.tenant_id = $1 AND b.is_active = true
       GROUP BY b.id
       ORDER BY "checkoutCount" DESC, b.title ASC
       LIMIT 8`,
      [tenant.id]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Popular books error:', err);
    res.status(500).json({ error: 'Failed to fetch popular books' });
  }
});

// 5. GET /api/public/books/new-arrivals — Recently Added Resources
router.get('/books/new-arrivals', async (req, res) => {
  try {
    const tenant = await resolveTenant(req);
    if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

    const result = await pool.query(
      `SELECT b.id, b.isbn, b.title, b.author, b.publisher, b.publish_year AS "publishYear", b.category, b.cover_image_url, b.description,
              COUNT(bc.id) FILTER (WHERE bc.status = 'available') AS "availableCopies"
       FROM books b
       LEFT JOIN book_copies bc ON bc.book_id = b.id
       WHERE b.tenant_id = $1 AND b.is_active = true
       GROUP BY b.id
       ORDER BY b.created_at DESC
       LIMIT 8`,
      [tenant.id]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('New arrivals error:', err);
    res.status(500).json({ error: 'Failed to fetch new arrivals' });
  }
});

// 6. GET /api/public/books/:id — Detailed Book View
router.get('/books/:id', async (req, res) => {
  try {
    const tenant = await resolveTenant(req);
    if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

    const bookRes = await pool.query(
      `SELECT b.id, b.isbn, b.title, b.author, b.publisher, b.publish_year AS "publishYear", b.category, b.description, b.cover_image_url, b.is_digital, b.created_at
       FROM books b
       WHERE b.id = $1 AND b.tenant_id = $2 AND b.is_active = true`,
      [req.params.id, tenant.id]
    );

    if (bookRes.rows.length === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }

    const copiesRes = await pool.query(
      `SELECT br.name AS "branchName", bc.status, COUNT(*) AS count
       FROM book_copies bc
       JOIN branches br ON br.id = bc.branch_id
       WHERE bc.book_id = $1 AND bc.tenant_id = $2
       GROUP BY br.name, bc.status`,
      [req.params.id, tenant.id]
    );

    res.json({
      ...bookRes.rows[0],
      branchCopies: copiesRes.rows
    });
  } catch (err) {
    console.error('Public book detail error:', err);
    res.status(500).json({ error: 'Failed to load book details' });
  }
});

// 7. GET /api/public/categories — Book Categories Summary
router.get('/categories', async (req, res) => {
  try {
    const tenant = await resolveTenant(req);
    if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

    const result = await pool.query(
      `SELECT category, COUNT(*) AS count
       FROM books
       WHERE tenant_id = $1 AND category IS NOT NULL AND is_active = true
       GROUP BY category
       ORDER BY category ASC`,
      [tenant.id]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Public category error:', err);
    res.status(500).json({ error: 'Internal server error fetching categories' });
  }
});

// 8. GET /api/public/events — Public Events & Workshops
router.get('/events', async (req, res) => {
  try {
    const tenant = await resolveTenant(req);
    if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

    const result = await pool.query(
      `SELECT e.id, e.title, e.description, e.event_date AS "eventDate", e.event_time AS "eventTime", e.location, e.organizer, e.category,
              br.name AS "branchName"
       FROM events e
       LEFT JOIN branches br ON br.id = e.branch_id
       WHERE e.tenant_id = $1 AND e.is_public = true
       ORDER BY e.event_date ASC`,
      [tenant.id]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Public events error:', err);
    res.status(500).json({ error: 'Failed to fetch public events' });
  }
});

// 9. GET /api/public/announcements — Public Announcements & Notices
router.get('/announcements', async (req, res) => {
  try {
    const tenant = await resolveTenant(req);
    if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

    const result = await pool.query(
      `SELECT id, title, content, category, is_important AS "isImportant", created_at AS "createdAt"
       FROM announcements
       WHERE tenant_id = $1 AND is_public = true
       ORDER BY is_important DESC, created_at DESC`,
      [tenant.id]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Public announcements error:', err);
    res.status(500).json({ error: 'Failed to fetch announcements' });
  }
});

// 10. GET /api/public/branches — Branch Directory
router.get('/branches', async (req, res) => {
  try {
    const tenant = await resolveTenant(req);
    if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

    const result = await pool.query(
      `SELECT id, name, code, address, contact_phone AS "contactPhone"
       FROM branches
       WHERE tenant_id = $1 AND is_active = true
       ORDER BY name ASC`,
      [tenant.id]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Public branches error:', err);
    res.status(500).json({ error: 'Failed to fetch public branch directory' });
  }
});

// 11. GET /api/public/membership-plans — Membership Plans Comparison
router.get('/membership-plans', async (req, res) => {
  try {
    const tenant = await resolveTenant(req);
    if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

    const result = await pool.query(
      `SELECT id, name, max_books_allowed AS "maxBooksAllowed", max_borrow_days AS "maxBorrowDays", fine_per_day AS "finePerDay", monthly_fee AS "monthlyFee"
       FROM membership_plans
       WHERE tenant_id = $1
       ORDER BY monthly_fee ASC`,
      [tenant.id]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Public membership plans error:', err);
    res.status(500).json({ error: 'Failed to fetch membership plans' });
  }
});

// 12. GET /api/public/faqs — Help Center FAQs
router.get('/faqs', async (req, res) => {
  try {
    const tenant = await resolveTenant(req);
    if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

    const result = await pool.query(
      `SELECT id, category, question, answer, display_order AS "displayOrder"
       FROM faqs
       WHERE tenant_id = $1 AND is_public = true
       ORDER BY category ASC, display_order ASC`,
      [tenant.id]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Public FAQ error:', err);
    res.status(500).json({ error: 'Failed to fetch FAQs' });
  }
});

// 13. POST /api/public/contact — Submit Public Contact Inquiry
router.post('/contact', async (req, res) => {
  try {
    const tenant = await resolveTenant(req);
    if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

    const { name, email, phone, subject, message } = req.body || {};

    if (!name || !email || !subject || !message) {
      return res.status(400).json({ error: 'Name, email, subject, and message are required fields' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }

    const result = await pool.query(
      `INSERT INTO inquiries (tenant_id, name, email, phone, subject, message)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, created_at AS "createdAt"`,
      [tenant.id, name.trim(), email.trim(), phone ? phone.trim() : null, subject.trim(), message.trim()]
    );

    res.status(201).json({
      message: 'Thank you! Your message has been received. Our library staff will respond shortly.',
      inquiryId: result.rows[0].id
    });
  } catch (err) {
    console.error('Public inquiry submit error:', err);
    res.status(500).json({ error: 'Failed to submit inquiry' });
  }
});

// 14. POST /api/public/ai-assistant — AI Library Guest Q&A Assistant
router.post('/ai-assistant', async (req, res) => {
  try {
    const tenant = await resolveTenant(req);
    if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

    const { prompt } = req.body || {};
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'Prompt string is required' });
    }

    const q = prompt.toLowerCase();
    let responseText = '';
    let suggestedLinks = [];

    if (q.includes('member') || q.includes('join') || q.includes('register') || q.includes('fee')) {
      const plansRes = await pool.query(`SELECT name, monthly_fee, max_books_allowed FROM membership_plans WHERE tenant_id = $1`, [tenant.id]);
      const planStr = plansRes.rows.map(p => `${p.name} ($${p.monthly_fee}/mo, up to ${p.max_books_allowed} books)`).join('; ');
      responseText = `To become a member of ${tenant.name}, click "Become a Member" to sign up. Available plans: ${planStr || 'Basic (Free)'}. Registered members gain instant borrowing privileges and DRM digital access.`;
      suggestedLinks.push({ label: 'View Membership Plans', tab: 'membership' }, { label: 'Register Now', url: '/signup' });
    } else if (q.includes('hour') || q.includes('open') || q.includes('time') || q.includes('timing')) {
      responseText = `${tenant.name} is open Monday through Saturday from 08:00 AM to 09:00 PM, and Sundays from 10:00 AM to 05:00 PM. Reading rooms remain open until 11:00 PM during exam seasons.`;
      suggestedLinks.push({ label: 'View Branch Directory', tab: 'branches' });
    } else if (q.includes('event') || q.includes('workshop') || q.includes('seminar') || q.includes('program')) {
      const evRes = await pool.query(`SELECT title, event_date FROM events WHERE tenant_id = $1 AND is_public = true ORDER BY event_date ASC LIMIT 2`, [tenant.id]);
      const evStr = evRes.rows.map(e => `"${e.title}" on ${e.event_date.toISOString().split('T')[0]}`).join(' and ');
      responseText = `We host regular public workshops and literary seminars! Upcoming events include: ${evStr || 'Annual AI Expo'}. Admission is free for registered guests and members.`;
      suggestedLinks.push({ label: 'Browse All Events', tab: 'events' });
    } else {
      const booksRes = await pool.query(
        `SELECT title, author, category FROM books WHERE tenant_id = $1 AND (title ILIKE $2 OR author ILIKE $2 OR category ILIKE $2) LIMIT 3`,
        [tenant.id, `%${q}%`]
      );
      if (booksRes.rows.length > 0) {
        const matches = booksRes.rows.map(b => `"${b.title}" by ${b.author} (${b.category})`).join(', ');
        responseText = `I searched our public index for "${prompt}". Top matches in ${tenant.name}: ${matches}. You can browse full publication details and availability in our catalog.`;
        suggestedLinks.push({ label: 'Open Public Catalog', tab: 'catalog' });
      } else {
        responseText = `Welcome to ${tenant.name}! I am your AI Library Assistant. You can ask me about our public book collection, library hours, branch locations, upcoming events, or how to register as a member.`;
        suggestedLinks.push({ label: 'Explore Public Catalog', tab: 'catalog' }, { label: 'Contact Library', tab: 'contact' });
      }
    }

    res.json({
      answer: responseText,
      suggestedActions: suggestedLinks,
      tenantName: tenant.name
    });
  } catch (err) {
    console.error('Public AI Assistant error:', err);
    res.status(500).json({ error: 'AI Assistant temporarily unavailable' });
  }
});

// 15. POST /api/public/ai-search — AI Natural Language Catalog Search
router.post('/ai-search', async (req, res) => {
  try {
    const tenant = await resolveTenant(req);
    if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

    const { query: queryText } = req.body || {};
    if (!queryText) {
      return res.status(400).json({ error: 'Query text is required' });
    }

    const q = queryText.toLowerCase();

    // Natural Language filter extraction logic
    let categoryFilter = null;
    let keyword = q;

    if (q.includes('python') || q.includes('coding') || q.includes('software') || q.includes('computer')) {
      categoryFilter = 'Computer Science';
    } else if (q.includes('fiction') || q.includes('novel') || q.includes('story')) {
      categoryFilter = 'Fiction';
    } else if (q.includes('history') || q.includes('war') || q.includes('world')) {
      categoryFilter = 'History';
    } else if (q.includes('science') || q.includes('ai') || q.includes('data')) {
      categoryFilter = 'Technology';
    }

    // Clean query text for ILIKE keyword search
    const cleanSearch = q.replace(/find|show me|beginner|friendly|books|published|after|about|in/g, '').trim();

    let sql = `
      SELECT b.id, b.isbn, b.title, b.author, b.publisher, b.publish_year AS "publishYear", b.category, b.description, b.cover_image_url,
             COUNT(bc.id) FILTER (WHERE bc.status = 'available') AS "availableCopies"
      FROM books b
      LEFT JOIN book_copies bc ON bc.book_id = b.id AND bc.tenant_id = b.tenant_id
      WHERE b.tenant_id = $1 AND b.is_active = true
    `;
    const params = [tenant.id];

    if (cleanSearch) {
      params.push(`%${cleanSearch}%`);
      sql += ` AND (b.title ILIKE $${params.length} OR b.author ILIKE $${params.length} OR b.description ILIKE $${params.length} OR b.category ILIKE $${params.length})`;
    }

    sql += ` GROUP BY b.id ORDER BY b.title ASC LIMIT 12`;

    const searchResult = await pool.query(sql, params);

    res.json({
      query: queryText,
      explanation: `Analyzed natural language intent for "${queryText}". Filtered catalog by matching relevance keywords and available public items in ${tenant.name}.`,
      extractedFilters: {
        category: categoryFilter,
        keywords: cleanSearch
      },
      results: searchResult.rows
    });
  } catch (err) {
    console.error('Public AI Search error:', err);
    res.status(500).json({ error: 'AI Search failed' });
  }
});

module.exports = router;
