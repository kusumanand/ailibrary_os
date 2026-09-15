const pool = require('../../db/pool');

/**
 * Guest Repository
 * Pure database queries for guest visitors, visits, requests, and enquiries.
 */
class GuestRepository {
  async getMetrics(tenantId, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bId = isUuid ? branchId : null;
    const bFilter = bId ? `AND branch_id = $2` : '';
    const params = bId ? [tenantId, bId] : [tenantId];

    const [totalRes, insideRes, todayRes, pendingReqRes, openEnqRes, convertedRes, activePassesRes] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS count FROM guest_visitors WHERE tenant_id = $1 ${bFilter}`, params),
      pool.query(`SELECT COUNT(*)::int AS count FROM guest_visitors WHERE tenant_id = $1 AND status = 'currently_inside' ${bFilter}`, params),
      pool.query(`SELECT COUNT(*)::int AS count FROM guest_visitors WHERE tenant_id = $1 AND DATE(created_at) = CURRENT_DATE ${bFilter}`, params),
      pool.query(`SELECT COUNT(*)::int AS count FROM guest_requests WHERE tenant_id = $1 AND status IN ('new', 'pending', 'under_review') ${bFilter}`, params),
      pool.query(`SELECT COUNT(*)::int AS count FROM guest_enquiries WHERE tenant_id = $1 AND status IN ('new', 'assigned', 'in_progress') ${bFilter}`, params),
      pool.query(`SELECT COUNT(*)::int AS count FROM guest_visitors WHERE tenant_id = $1 AND membership_status = 'converted' ${bFilter}`, params),
      pool.query(`SELECT COUNT(*)::int AS count FROM guest_visitors WHERE tenant_id = $1 AND status IN ('currently_inside', 'approved', 'scheduled') AND valid_until >= NOW() ${bFilter}`, params)
    ]);

    const guestTypeDistRes = await pool.query(
      `SELECT guest_type, COUNT(*)::int AS count FROM guest_visitors WHERE tenant_id = $1 ${bFilter} GROUP BY guest_type ORDER BY count DESC`,
      params
    );

    const sourceDistRes = await pool.query(
      `SELECT COALESCE(institution, 'Walk-in / Direct') AS source, COUNT(*)::int AS count 
       FROM guest_visitors WHERE tenant_id = $1 ${bFilter} GROUP BY source ORDER BY count DESC LIMIT 5`,
      params
    );

    return {
      totalGuests: totalRes.rows[0]?.count || 0,
      currentlyInside: insideRes.rows[0]?.count || 0,
      todaysVisitors: todayRes.rows[0]?.count || 0,
      pendingRequests: pendingReqRes.rows[0]?.count || 0,
      openEnquiries: openEnqRes.rows[0]?.count || 0,
      convertedMembers: convertedRes.rows[0]?.count || 0,
      activePasses: activePassesRes.rows[0]?.count || 0,
      guestTypeDistribution: guestTypeDistRes.rows,
      sourceDistribution: sourceDistRes.rows
    };
  }

  async listVisitors({ tenantId, search, status, guestType, effectiveBranchId, limit = 50, offset = 0 }) {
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
    return result.rows;
  }

  async createVisitor({
    tenantId,
    effectiveBranchId,
    guestCode,
    fullName,
    email,
    phone,
    guestType,
    institution,
    purposeOfVisit,
    permittedAreas,
    identificationType,
    identificationNumber,
    hours
  }) {
    const res = await pool.query(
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
    return res.rows[0];
  }

  async getVisitorById(id, tenantId) {
    const res = await pool.query(
      `SELECT g.*, b.name AS branch_name
       FROM guest_visitors g
       LEFT JOIN branches b ON g.branch_id = b.id
       WHERE g.id = $1 AND g.tenant_id = $2`,
      [id, tenantId]
    );
    return res.rows[0] || null;
  }

  async getVisitorTimeline(id, tenantId) {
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

    return {
      visits: visitsRes.rows,
      requests: requestsRes.rows,
      enquiries: enquiriesRes.rows
    };
  }

  async updateVisitorProfile(id, tenantId, payload) {
    const fullName = payload.fullName || null;
    const email = payload.email || null;
    const phone = payload.phone || null;
    const guestType = payload.guestType || null;
    const institution = payload.institution || null;
    const purposeOfVisit = payload.purposeOfVisit || null;
    const identificationType = payload.identificationType || null;
    const identificationNumber = payload.identificationNumber || payload.governmentId || payload.government_id || null;

    const res = await pool.query(
      `UPDATE guest_visitors
       SET full_name = COALESCE($1, full_name),
           email = COALESCE($2, email),
           phone = COALESCE($3, phone),
           guest_type = COALESCE($4, guest_type),
           institution = COALESCE($5, institution),
           purpose_of_visit = COALESCE($6, purpose_of_visit),
           identification_type = COALESCE($7, identification_type),
           identification_number = COALESCE($8, identification_number),
           updated_at = NOW()
       WHERE id = $9 AND tenant_id = $10
       RETURNING *`,
      [fullName, email, phone, guestType, institution, purposeOfVisit, identificationType, identificationNumber, id, tenantId]
    );
    return res.rows[0] || null;
  }

  async updateStatus(id, tenantId, status) {
    const res = await pool.query(
      `UPDATE guest_visitors SET status = $1, updated_at = NOW() WHERE id = $2 AND tenant_id = $3 RETURNING *`,
      [status, id, tenantId]
    );
    return res.rows[0] || null;
  }

  async findUserByEmail(email, tenantId) {
    const res = await pool.query(
      `SELECT id FROM users WHERE email = $1 AND tenant_id = $2`,
      [email, tenantId]
    );
    return res.rows[0] || null;
  }

  async createMemberUser(tenantId, email, name) {
    const res = await pool.query(
      `INSERT INTO users (
        tenant_id, email, password_hash, full_name, role, is_active, card_status
      ) VALUES (
        $1, $2, '$2a$10$w8.b1z9QeZ6/vB1k5Z1UxeM5q4A0.O.LgP4s3V5w8.b1z9QeZ6/vB', $3, 'member', true, 'active'
      ) RETURNING id`,
      [tenantId, email, name]
    );
    return res.rows[0]?.id;
  }

  async markConverted(id, tenantId, memberId) {
    await pool.query(
      `UPDATE guest_visitors 
       SET membership_status = 'converted', converted_member_id = $1, updated_at = NOW() 
       WHERE id = $2 AND tenant_id = $3`,
      [memberId, id, tenantId]
    );
  }

  async createNotification(tenantId, recipientId, title, message) {
    await pool.query(
      `INSERT INTO notifications (tenant_id, recipient_id, title, message, type, category, priority)
       VALUES ($1, $2, $3, $4, 'system', 'membership', 'high')`,
      [tenantId, recipientId, title, message]
    );
  }

  async checkInVisitor(id, tenantId, purposeOfVisit, userId, notes) {
    await pool.query(
      `UPDATE guest_visitors SET status = 'currently_inside', last_visit_at = NOW(), updated_at = NOW() WHERE id = $1 AND tenant_id = $2`,
      [id, tenantId]
    );

    const visitRes = await pool.query(
      `INSERT INTO guest_visits (tenant_id, guest_id, check_in_time, purpose, host_staff_id, notes, status)
       VALUES ($1, $2, NOW(), $3, $4, $5, 'checked_in')
       RETURNING *`,
      [tenantId, id, purposeOfVisit, userId, notes || null]
    );
    return visitRes.rows[0];
  }

  async getActiveVisit(guestId, tenantId) {
    const res = await pool.query(
      `SELECT * FROM guest_visits WHERE guest_id = $1 AND tenant_id = $2 AND check_out_time IS NULL ORDER BY check_in_time DESC LIMIT 1`,
      [guestId, tenantId]
    );
    return res.rows[0] || null;
  }

  async checkOutVisit(visitId, durationMinutes) {
    await pool.query(
      `UPDATE guest_visits SET check_out_time = NOW(), duration_minutes = $1, status = 'checked_out', updated_at = NOW() WHERE id = $2`,
      [durationMinutes, visitId]
    );
  }

  async checkOutVisitorRecord(id, tenantId) {
    await pool.query(
      `UPDATE guest_visitors SET status = 'checked_out', updated_at = NOW() WHERE id = $1 AND tenant_id = $2`,
      [id, tenantId]
    );
  }

  async getVisitorWithDetails(id, tenantId) {
    const res = await pool.query(
      `SELECT g.*, b.name AS branch_name, t.name AS tenant_name
       FROM guest_visitors g
       JOIN tenants t ON g.tenant_id = t.id
       LEFT JOIN branches b ON g.branch_id = b.id
       WHERE g.id = $1 AND g.tenant_id = $2`,
      [id, tenantId]
    );
    return res.rows[0] || null;
  }

  // --- Sub-Domain: Visits ---
  async listAllVisits(tenantId, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bFilter = isUuid ? `AND v.branch_id = $2` : '';
    const params = isUuid ? [tenantId, branchId] : [tenantId];
    const res = await pool.query(
      `SELECT v.*, g.full_name AS guest_name, g.guest_code, u.full_name AS host_staff_name
       FROM guest_visits v
       JOIN guest_visitors g ON v.guest_id = g.id
       LEFT JOIN users u ON v.host_staff_id = u.id
       WHERE v.tenant_id = $1 ${bFilter}
       ORDER BY v.check_in_time DESC LIMIT 100`,
      params
    );
    return res.rows;
  }

  async logVisit({ tenantId, guestId, purpose, staffId, notes }) {
    const res = await pool.query(
      `INSERT INTO guest_visits (tenant_id, guest_id, check_in_time, purpose, host_staff_id, notes, status)
       VALUES ($1, $2, NOW(), $3, $4, $5, 'checked_in')
       RETURNING *`,
      [tenantId, guestId, purpose || 'Library Access', staffId, notes || null]
    );
    return res.rows[0];
  }

  async completeVisit(id, tenantId) {
    const res = await pool.query(
      `UPDATE guest_visits 
       SET check_out_time = NOW(), status = 'checked_out', updated_at = NOW() 
       WHERE id = $1 AND tenant_id = $2
       RETURNING *`,
      [id, tenantId]
    );
    return res.rows[0] || null;
  }

  // --- Sub-Domain: Requests ---
  async listAllRequests(tenantId, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bFilter = isUuid ? `AND r.branch_id = $2` : '';
    const params = isUuid ? [tenantId, branchId] : [tenantId];
    const res = await pool.query(
      `SELECT r.*, u.full_name AS staff_handler_name
       FROM guest_requests r
       LEFT JOIN users u ON r.handled_by = u.id
       WHERE r.tenant_id = $1 ${bFilter}
       ORDER BY r.created_at DESC LIMIT 100`,
      params
    );
    return res.rows;
  }

  async createRequest({ tenantId, guestId, guestName, guestEmail, requestType, subject, details, priority }) {
    const res = await pool.query(
      `INSERT INTO guest_requests (
        tenant_id, guest_id, guest_name, guest_email, request_type, subject, details, priority, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'new')
      RETURNING *`,
      [tenantId, guestId || null, guestName || null, guestEmail || null, requestType || 'general', subject || 'Guest Inquiry', details || '', priority || 'normal']
    );
    return res.rows[0];
  }

  async updateRequest(id, tenantId, { status, responseNotes, userId, isResolved }) {
    const res = await pool.query(
      `UPDATE guest_requests
       SET status = $1, response_notes = $2, handled_by = $3, resolved_at = (CASE WHEN $4::boolean THEN NOW() ELSE resolved_at END), updated_at = NOW()
       WHERE id = $5 AND tenant_id = $6
       RETURNING *`,
      [status, responseNotes || null, userId, isResolved, id, tenantId]
    );
    return res.rows[0] || null;
  }

  // --- Sub-Domain: Enquiries ---
  async listAllEnquiries(tenantId, branchId = null) {
    const isUuid = branchId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(branchId);
    const bFilter = isUuid ? `AND e.branch_id = $2` : '';
    const params = isUuid ? [tenantId, branchId] : [tenantId];
    const res = await pool.query(
      `SELECT e.*, u.full_name AS assigned_staff_name
       FROM guest_enquiries e
       LEFT JOIN users u ON e.assigned_to = u.id
       WHERE e.tenant_id = $1 ${bFilter}
       ORDER BY e.created_at DESC LIMIT 100`,
      params
    );
    return res.rows;
  }

  async createEnquiry({ tenantId, guestId, guestName, guestEmail, guestPhone, category, subject, message, priority }) {
    const res = await pool.query(
      `INSERT INTO guest_enquiries (
        tenant_id, guest_id, guest_name, guest_email, guest_phone, category, subject, message, priority, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'new')
      RETURNING *`,
      [tenantId, guestId || null, guestName || null, guestEmail || null, guestPhone || null, category || 'general', subject, message, priority || 'normal']
    );
    return res.rows[0];
  }

  async updateEnquiry(id, tenantId, { response, status, assignedTo }) {
    const res = await pool.query(
      `UPDATE guest_enquiries
       SET response = COALESCE($1, response),
           status = COALESCE($2, status),
           assigned_to = COALESCE($3, assigned_to),
           resolved_at = CASE WHEN $2 IN ('resolved', 'closed') THEN NOW() ELSE resolved_at END,
           updated_at = NOW()
       WHERE id = $4 AND tenant_id = $5
       RETURNING *`,
      [response, status, assignedTo, id, tenantId]
    );
    return res.rows[0] || null;
  }
}

module.exports = new GuestRepository();
