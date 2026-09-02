const express = require('express');
const pool = require('../db/pool');
const { authenticate, requireTenant, requirePermission } = require('../middleware/rbac');
const { logAction } = require('../utils/audit');

// ─────────────────────────────────────────────────────────────────────────────
// 1. GUESTS MAIN ROUTER
// ─────────────────────────────────────────────────────────────────────────────
const guestsRouter = express.Router();
guestsRouter.use(authenticate, requireTenant);

// Telemetry & Metrics
guestsRouter.get(['/metrics', '/reports'], requirePermission('GUEST_VIEW', 'GUEST_REPORT_VIEW', 'GUEST_MANAGE'), async (req, res, next) => {
  try {
    const tenantId = req.tenantId;

    const [totalRes, insideRes, todayRes, pendingReqRes, openEnqRes, convertedRes, activePassesRes] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS count FROM guest_visitors WHERE tenant_id = $1`, [tenantId]),
      pool.query(`SELECT COUNT(*)::int AS count FROM guest_visitors WHERE tenant_id = $1 AND status = 'currently_inside'`, [tenantId]),
      pool.query(`SELECT COUNT(*)::int AS count FROM guest_visitors WHERE tenant_id = $1 AND DATE(created_at) = CURRENT_DATE`, [tenantId]),
      pool.query(`SELECT COUNT(*)::int AS count FROM guest_requests WHERE tenant_id = $1 AND status IN ('new', 'pending', 'under_review')`, [tenantId]),
      pool.query(`SELECT COUNT(*)::int AS count FROM guest_enquiries WHERE tenant_id = $1 AND status IN ('new', 'assigned', 'in_progress')`, [tenantId]),
      pool.query(`SELECT COUNT(*)::int AS count FROM guest_visitors WHERE tenant_id = $1 AND membership_status = 'converted'`, [tenantId]),
      pool.query(`SELECT COUNT(*)::int AS count FROM guest_visitors WHERE tenant_id = $1 AND status IN ('currently_inside', 'approved', 'scheduled') AND valid_until >= NOW()`, [tenantId])
    ]);

    const guestTypeDistRes = await pool.query(
      `SELECT guest_type, COUNT(*)::int AS count FROM guest_visitors WHERE tenant_id = $1 GROUP BY guest_type ORDER BY count DESC`,
      [tenantId]
    );

    const sourceDistRes = await pool.query(
      `SELECT COALESCE(institution, 'Walk-in / Direct') AS source, COUNT(*)::int AS count 
       FROM guest_visitors WHERE tenant_id = $1 GROUP BY source ORDER BY count DESC LIMIT 5`,
      [tenantId]
    );

    res.json({
      totalGuests: totalRes.rows[0]?.count || 0,
      currentlyInside: insideRes.rows[0]?.count || 0,
      todaysVisitors: todayRes.rows[0]?.count || 0,
      pendingRequests: pendingReqRes.rows[0]?.count || 0,
      openEnquiries: openEnqRes.rows[0]?.count || 0,
      convertedMembers: convertedRes.rows[0]?.count || 0,
      activePasses: activePassesRes.rows[0]?.count || 0,
      guestTypeDistribution: guestTypeDistRes.rows,
      sourceDistribution: sourceDistRes.rows
    });
  } catch (err) {
    next(err);
  }
});

// Search & Directory
guestsRouter.get(['/', '/visitors'], requirePermission('GUEST_VIEW', 'GUEST_MANAGE'), async (req, res, next) => {
  try {
    const tenantId = req.tenantId;
    const { search, status, guestType, branchId, page = 1, limit = 50 } = req.query;
    const offset = (Math.max(parseInt(page, 10), 1) - 1) * Math.min(Math.max(parseInt(limit, 10), 1), 200);

    const effectiveBranchId = branchId || (['librarian', 'assistant_librarian'].includes(req.user?.role) ? req.branchId : null);

    let query = `
      SELECT g.*, b.name AS branch_name,
             (SELECT COUNT(*)::int FROM guest_visits v WHERE v.guest_id = g.id) AS visit_count
      FROM guest_visitors g
      LEFT JOIN branches b ON g.branch_id = b.id
      WHERE g.tenant_id = $1
    `;
    const params = [tenantId];

    if (search) {
      params.push(`%${search.trim()}%`);
      query += ` AND (g.full_name ILIKE $${params.length} OR g.guest_code ILIKE $${params.length} OR g.email ILIKE $${params.length} OR g.phone ILIKE $${params.length} OR g.institution ILIKE $${params.length})`;
    }

    if (status && status !== 'all') {
      params.push(status);
      query += ` AND g.status = $${params.length}`;
    }

    if (guestType && guestType !== 'all') {
      params.push(guestType);
      query += ` AND g.guest_type = $${params.length}`;
    }

    if (effectiveBranchId) {
      params.push(effectiveBranchId);
      query += ` AND g.branch_id = $${params.length}`;
    }

    query += ` ORDER BY g.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(parseInt(limit, 10) || 50, offset);

    const result = await pool.query(query, params);
    res.json({ visitors: result.rows, total: result.rows.length });
  } catch (err) {
    next(err);
  }
});

// Register Walk-In Guest
guestsRouter.post(['/', '/visitors'], requirePermission('GUEST_CREATE', 'GUEST_MANAGE'), async (req, res, next) => {
  try {
    const tenantId = req.tenantId;
    const {
      fullName,
      email,
      phone,
      guestType,
      institution,
      purposeOfVisit,
      permittedAreas,
      identificationType,
      identificationNumber,
      branchId,
      validHours
    } = req.body;

    if (!fullName || !purposeOfVisit) {
      return res.status(400).json({ error: 'Full name and purpose of visit are required.' });
    }

    const effectiveBranchId = branchId || (['librarian', 'assistant_librarian'].includes(req.user?.role) ? req.branchId : null);
    const guestCode = `GST-${Math.floor(1000 + Math.random() * 9000)}`;
    const hours = parseInt(validHours || 24, 10);

    const insertRes = await pool.query(
      `INSERT INTO guest_visitors (
        tenant_id, branch_id, guest_code, full_name, email, phone, guest_type,
        institution, purpose_of_visit, permitted_areas, identification_type,
        identification_number, status, valid_from, valid_until, membership_status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'scheduled', NOW(), NOW() + ($13 || ' hours')::INTERVAL, 'non_member')
      RETURNING *`,
      [
        tenantId,
        effectiveBranchId,
        guestCode,
        fullName,
        email || null,
        phone || null,
        guestType || 'general',
        institution || null,
        purposeOfVisit,
        permittedAreas && Array.isArray(permittedAreas) ? permittedAreas : ['reading_room'],
        identificationType || 'government_id',
        identificationNumber || null,
        hours
      ]
    );

    const guest = insertRes.rows[0];

    await logAction({
      tenantId,
      userId: req.user.userId,
      action: 'GUEST_REGISTER',
      resourceType: 'guest_visitors',
      resourceId: guest.id,
      details: { guestCode, fullName, guestType: guest.guest_type }
    });

    res.status(201).json({ message: 'Guest registered successfully', guest });
  } catch (err) {
    next(err);
  }
});

// Guest Details & History
guestsRouter.get(['/:id', '/visitors/:id'], requirePermission('GUEST_VIEW', 'GUEST_MANAGE'), async (req, res, next) => {
  try {
    const tenantId = req.tenantId;
    const { id } = req.params;

    const guestRes = await pool.query(
      `SELECT g.*, b.name AS branch_name
       FROM guest_visitors g
       LEFT JOIN branches b ON g.branch_id = b.id
       WHERE g.id = $1 AND g.tenant_id = $2`,
      [id, tenantId]
    );

    if (!guestRes.rows.length) {
      return res.status(404).json({ error: 'Guest visitor record not found.' });
    }

    const [visitsRes, requestsRes, enquiriesRes] = await Promise.all([
      pool.query(
        `SELECT v.*, u.full_name AS host_staff_name
         FROM guest_visits v
         LEFT JOIN users u ON v.host_staff_id = u.id
         WHERE v.guest_id = $1 AND v.tenant_id = $2
         ORDER BY v.check_in_time DESC`,
        [id, tenantId]
      ),
      pool.query(
        `SELECT r.*, u.full_name AS staff_handler_name
         FROM guest_requests r
         LEFT JOIN users u ON r.handled_by = u.id
         WHERE r.guest_id = $1 AND r.tenant_id = $2
         ORDER BY r.created_at DESC`,
        [id, tenantId]
      ),
      pool.query(
        `SELECT e.*, u.full_name AS assigned_staff_name
         FROM guest_enquiries e
         LEFT JOIN users u ON e.assigned_to = u.id
         WHERE e.guest_id = $1 AND e.tenant_id = $2
         ORDER BY e.created_at DESC`,
        [id, tenantId]
      )
    ]);

    res.json({
      guest: guestRes.rows[0],
      visits: visitsRes.rows,
      requests: requestsRes.rows,
      enquiries: enquiriesRes.rows
    });
  } catch (err) {
    next(err);
  }
});

// Update Guest Profile
guestsRouter.patch(['/:id', '/visitors/:id'], requirePermission('GUEST_UPDATE', 'GUEST_MANAGE'), async (req, res, next) => {
  try {
    const tenantId = req.tenantId;
    const { id } = req.params;
    const { fullName, email, phone, guestType, institution, purposeOfVisit } = req.body;

    const result = await pool.query(
      `UPDATE guest_visitors
       SET full_name = COALESCE($1, full_name),
           email = COALESCE($2, email),
           phone = COALESCE($3, phone),
           guest_type = COALESCE($4, guest_type),
           institution = COALESCE($5, institution),
           purpose_of_visit = COALESCE($6, purpose_of_visit),
           updated_at = NOW()
       WHERE id = $7 AND tenant_id = $8
       RETURNING *`,
      [fullName, email, phone, guestType, institution, purposeOfVisit, id, tenantId]
    );

    if (!result.rows.length) {
      return res.status(404).json({ error: 'Guest not found' });
    }

    await logAction({
      tenantId,
      userId: req.user.userId,
      action: 'GUEST_UPDATE',
      resourceType: 'guest_visitors',
      resourceId: id,
      details: { fullName }
    });

    res.json({ message: 'Guest profile updated.', guest: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

// Block & Unblock Guest
guestsRouter.post(['/:id/block', '/visitors/:id/block'], requirePermission('GUEST_BLOCK', 'GUEST_MANAGE'), async (req, res, next) => {
  try {
    const tenantId = req.tenantId;
    const { id } = req.params;
    const { reason } = req.body;

    const result = await pool.query(
      `UPDATE guest_visitors SET status = 'blocked', updated_at = NOW() WHERE id = $1 AND tenant_id = $2 RETURNING *`,
      [id, tenantId]
    );

    if (!result.rows.length) return res.status(404).json({ error: 'Guest not found' });

    await logAction({
      tenantId,
      userId: req.user.userId,
      action: 'GUEST_BLOCK',
      resourceType: 'guest_visitors',
      resourceId: id,
      details: { reason }
    });

    res.json({ message: 'Guest has been blocked.', guest: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

guestsRouter.post(['/:id/unblock', '/visitors/:id/unblock'], requirePermission('GUEST_BLOCK', 'GUEST_MANAGE'), async (req, res, next) => {
  try {
    const tenantId = req.tenantId;
    const { id } = req.params;

    const result = await pool.query(
      `UPDATE guest_visitors SET status = 'scheduled', updated_at = NOW() WHERE id = $1 AND tenant_id = $2 RETURNING *`,
      [id, tenantId]
    );

    if (!result.rows.length) return res.status(404).json({ error: 'Guest not found' });

    await logAction({
      tenantId,
      userId: req.user.userId,
      action: 'GUEST_UNBLOCK',
      resourceType: 'guest_visitors',
      resourceId: id,
      details: {}
    });

    res.json({ message: 'Guest has been unblocked.', guest: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

// Convert Guest to Member
guestsRouter.post(['/:id/convert-member', '/visitors/:id/convert-member'], requirePermission('GUEST_CONVERT_MEMBER', 'MEMBER_CREATE', 'GUEST_MANAGE'), async (req, res, next) => {
  try {
    const tenantId = req.tenantId;
    const { id } = req.params;
    const { membershipType = 'standard', branchId } = req.body;

    const guestRes = await pool.query(
      `SELECT * FROM guest_visitors WHERE id = $1 AND tenant_id = $2`,
      [id, tenantId]
    );

    if (!guestRes.rows.length) {
      return res.status(404).json({ error: 'Guest not found.' });
    }

    const guest = guestRes.rows[0];

    if (guest.membership_status === 'converted' && guest.converted_member_id) {
      return res.status(400).json({ error: 'Guest has already been converted to a member.' });
    }

    const memberEmail = guest.email || `${guest.guest_code.toLowerCase()}@member.local`;
    const memberName = guest.full_name;

    // Check if user already exists
    let memberId;
    const existingUser = await pool.query(
      `SELECT id FROM users WHERE email = $1 AND tenant_id = $2`,
      [memberEmail, tenantId]
    );

    if (existingUser.rows.length) {
      memberId = existingUser.rows[0].id;
    } else {
      const userRes = await pool.query(
        `INSERT INTO users (
          tenant_id, email, password_hash, full_name, role, is_active, card_status
        ) VALUES (
          $1, $2, '$2a$10$w8.b1z9QeZ6/vB1k5Z1UxeM5q4A0.O.LgP4s3V5w8.b1z9QeZ6/vB', $3, 'member', true, 'active'
        ) RETURNING id`,
        [tenantId, memberEmail, memberName]
      );
      memberId = userRes.rows[0].id;
    }

    // Link guest record
    await pool.query(
      `UPDATE guest_visitors 
       SET membership_status = 'converted', converted_member_id = $1, updated_at = NOW() 
       WHERE id = $2 AND tenant_id = $3`,
      [memberId, id, tenantId]
    );

    // Create In-App Notification
    await pool.query(
      `INSERT INTO notifications (tenant_id, recipient_id, title, message, type, category, priority)
       VALUES ($1, $2, 'Welcome to Full Membership!', $3, 'system', 'membership', 'high')`,
      [
        tenantId,
        memberId,
        `Congratulations ${memberName}! Your guest account (${guest.guest_code}) has been upgraded to official library membership.`
      ]
    );

    await logAction({
      tenantId,
      userId: req.user.userId,
      action: 'GUEST_CONVERT_MEMBER',
      resourceType: 'guest_visitors',
      resourceId: id,
      details: { memberId, memberEmail, guestCode: guest.guest_code }
    });

    res.json({
      message: `Guest ${guest.full_name} successfully converted to Member!`,
      memberId,
      membershipType
    });
  } catch (err) {
    next(err);
  }
});

// Check-In & Check-Out Desk on Guest Object
guestsRouter.post(['/:id/check-in', '/visitors/:id/check-in'], requirePermission('GUEST_VISIT_CREATE', 'GUEST_MANAGE'), async (req, res, next) => {
  try {
    const tenantId = req.tenantId;
    const { id } = req.params;
    const { notes } = req.body;

    const guestRes = await pool.query(
      `SELECT * FROM guest_visitors WHERE id = $1 AND tenant_id = $2`,
      [id, tenantId]
    );

    if (!guestRes.rows.length) return res.status(404).json({ error: 'Guest not found.' });

    const guest = guestRes.rows[0];
    if (guest.status === 'currently_inside') {
      return res.status(400).json({ error: 'Guest is already checked inside.' });
    }

    await pool.query(
      `UPDATE guest_visitors SET status = 'currently_inside', last_visit_at = NOW(), updated_at = NOW() WHERE id = $1 AND tenant_id = $2`,
      [id, tenantId]
    );

    const visitRes = await pool.query(
      `INSERT INTO guest_visits (tenant_id, guest_id, check_in_time, purpose, host_staff_id, notes, status)
       VALUES ($1, $2, NOW(), $3, $4, $5, 'checked_in')
       RETURNING *`,
      [tenantId, id, guest.purpose_of_visit, req.user.userId, notes || null]
    );

    await logAction({
      tenantId,
      userId: req.user.userId,
      action: 'GUEST_CHECKIN',
      resourceType: 'guest_visitors',
      resourceId: id,
      details: { guestCode: guest.guest_code, fullName: guest.full_name }
    });

    res.json({ message: `${guest.full_name} checked in successfully.`, visit: visitRes.rows[0] });
  } catch (err) {
    next(err);
  }
});

guestsRouter.post(['/:id/check-out', '/visitors/:id/check-out'], requirePermission('GUEST_VISIT_UPDATE', 'GUEST_MANAGE'), async (req, res, next) => {
  try {
    const tenantId = req.tenantId;
    const { id } = req.params;

    const guestRes = await pool.query(
      `SELECT * FROM guest_visitors WHERE id = $1 AND tenant_id = $2`,
      [id, tenantId]
    );

    if (!guestRes.rows.length) return res.status(404).json({ error: 'Guest not found.' });

    const guest = guestRes.rows[0];

    const activeVisitRes = await pool.query(
      `SELECT * FROM guest_visits WHERE guest_id = $1 AND tenant_id = $2 AND check_out_time IS NULL ORDER BY check_in_time DESC LIMIT 1`,
      [id, tenantId]
    );

    if (activeVisitRes.rows.length) {
      const visitId = activeVisitRes.rows[0].id;
      const checkInTime = new Date(activeVisitRes.rows[0].check_in_time);
      const now = new Date();
      const durationMinutes = Math.max(1, Math.round((now - checkInTime) / (1000 * 60)));

      await pool.query(
        `UPDATE guest_visits SET check_out_time = NOW(), duration_minutes = $1, status = 'checked_out', updated_at = NOW() WHERE id = $2`,
        [durationMinutes, visitId]
      );
    }

    await pool.query(
      `UPDATE guest_visitors SET status = 'checked_out', updated_at = NOW() WHERE id = $1 AND tenant_id = $2`,
      [id, tenantId]
    );

    await logAction({
      tenantId,
      userId: req.user.userId,
      action: 'GUEST_CHECKOUT',
      resourceType: 'guest_visitors',
      resourceId: id,
      details: { guestCode: guest.guest_code, fullName: guest.full_name }
    });

    res.json({ message: `${guest.full_name} checked out successfully.` });
  } catch (err) {
    next(err);
  }
});

// Pass Generation
guestsRouter.post(['/:id/pass', '/visitors/:id/pass'], requirePermission('GUEST_VIEW', 'GUEST_MANAGE'), async (req, res, next) => {
  try {
    const tenantId = req.tenantId;
    const { id } = req.params;

    const guestRes = await pool.query(
      `SELECT g.*, b.name AS branch_name, t.name AS tenant_name
       FROM guest_visitors g
       JOIN tenants t ON g.tenant_id = t.id
       LEFT JOIN branches b ON g.branch_id = b.id
       WHERE g.id = $1 AND g.tenant_id = $2`,
      [id, tenantId]
    );

    if (!guestRes.rows.length) {
      return res.status(404).json({ error: 'Guest not found.' });
    }

    const g = guestRes.rows[0];

    const passPayload = {
      guestCode: g.guest_code,
      fullName: g.full_name,
      guestType: g.guest_type,
      institution: g.institution,
      permittedAreas: g.permitted_areas,
      validUntil: g.valid_until,
      tenantName: g.tenant_name,
      branchName: g.branch_name || 'Main Branch',
      qrData: `PASS:${g.guest_code}:${g.tenant_id}`
    };

    await logAction({
      tenantId,
      userId: req.user.userId,
      action: 'PASS_GENERATE',
      resourceType: 'guest_visitors',
      resourceId: id,
      details: { guestCode: g.guest_code }
    });

    res.json({ message: 'Visitor pass payload generated.', pass: passPayload });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// Sub-Routers (Extracted for strict SRP)
// ─────────────────────────────────────────────────────────────────────────────
const guestVisitsRouter = require('./guests/guest-visits.routes');
const guestRequestsRouter = require('./guests/guest-requests.routes');
const guestEnquiriesRouter = require('./guests/guest-enquiries.routes');

// Also attach sub-routes to main guestsRouter for backwards compatibility with `/api/guest-management/*`
guestsRouter.use('/visits', guestVisitsRouter);
guestsRouter.use('/requests', guestRequestsRouter);
guestsRouter.use('/enquiries', guestEnquiriesRouter);

module.exports = {
  guestsRouter,
  guestVisitsRouter,
  guestRequestsRouter,
  guestEnquiriesRouter
};
