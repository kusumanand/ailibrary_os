const express = require('express');
const pool = require('../db/pool');
const { authenticate, requireTenant, requirePermission } = require('../middleware/rbac');
const { logAction } = require('../utils/audit');
const { z } = require('zod');

const router = express.Router();
router.use(authenticate, requireTenant);

const settingsUpdateSchema = z.object({
  libraryName: z.string().min(1).max(255),
  address: z.string().max(2000).optional().nullable(),
  openingTime: z.string().regex(/^\d{2}:\d{2}$/, 'Expected HH:MM').optional(),
  closingTime: z.string().regex(/^\d{2}:\d{2}$/, 'Expected HH:MM').optional(),
  fineGracePeriodDays: z.number().int().min(0).max(30).optional(),
  maxRenewals: z.number().int().min(0).max(10).optional(),
  emailNotificationsEnabled: z.boolean().optional(),
  smsNotificationsEnabled: z.boolean().optional(),
  whatsappNotificationsEnabled: z.boolean().optional()
});

const holidaySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD'),
  name: z.string().min(1).max(200)
});

const planSchema = z.object({
  name: z.string().min(1).max(100),
  maxBooksAllowed: z.number().int().min(1).max(100),
  maxBorrowDays: z.number().int().min(1).max(365),
  finePerDay: z.number().min(0).max(1000),
  monthlyFee: z.number().min(0).max(100000)
});

// GET /api/settings — general tenant settings (auto-created row from migration)
router.get('/', requirePermission('TENANT_SETTINGS_VIEW'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT tenant_id AS "tenantId", library_name AS "libraryName", address,
              opening_time AS "openingTime", closing_time AS "closingTime",
              fine_grace_period_days AS "fineGracePeriodDays", max_renewals AS "maxRenewals",
              holidays, email_notifications_enabled AS "emailNotificationsEnabled",
              sms_notifications_enabled AS "smsNotificationsEnabled",
              whatsapp_notifications_enabled AS "whatsappNotificationsEnabled"
       FROM tenant_settings WHERE tenant_id = $1`,
      [req.tenantId]
    );
    if (result.rows.length === 0) {
      // Safety net for tenants created after this migration ran without a trigger.
      const created = await pool.query(
        `INSERT INTO tenant_settings (tenant_id, library_name)
         SELECT $1, name FROM tenants WHERE id = $1
         ON CONFLICT (tenant_id) DO NOTHING
         RETURNING tenant_id AS "tenantId", library_name AS "libraryName", address,
                   opening_time AS "openingTime", closing_time AS "closingTime",
                   fine_grace_period_days AS "fineGracePeriodDays", max_renewals AS "maxRenewals",
                   holidays, email_notifications_enabled AS "emailNotificationsEnabled",
                   sms_notifications_enabled AS "smsNotificationsEnabled",
                   whatsapp_notifications_enabled AS "whatsappNotificationsEnabled"`,
        [req.tenantId]
      );
      return res.json(created.rows[0]);
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Get settings error:', err);
    res.status(500).json({ error: 'Internal server error while fetching settings' });
  }
});

// PATCH /api/settings — update general settings (partial update)
router.patch('/', requirePermission('TENANT_SETTINGS_MANAGE'), async (req, res) => {
  const parsed = settingsUpdateSchema.partial({ libraryName: false }).safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten().fieldErrors });
  }
  const d = parsed.data;

  try {
    const result = await pool.query(
      `UPDATE tenant_settings SET
         library_name = COALESCE($1, library_name),
         address = COALESCE($2, address),
         opening_time = COALESCE($3, opening_time),
         closing_time = COALESCE($4, closing_time),
         fine_grace_period_days = COALESCE($5, fine_grace_period_days),
         max_renewals = COALESCE($6, max_renewals),
         email_notifications_enabled = COALESCE($7, email_notifications_enabled),
         sms_notifications_enabled = COALESCE($8, sms_notifications_enabled),
         whatsapp_notifications_enabled = COALESCE($9, whatsapp_notifications_enabled),
         updated_at = CURRENT_TIMESTAMP
       WHERE tenant_id = $10
       RETURNING tenant_id AS "tenantId", library_name AS "libraryName", address,
                 opening_time AS "openingTime", closing_time AS "closingTime",
                 fine_grace_period_days AS "fineGracePeriodDays", max_renewals AS "maxRenewals",
                 holidays, email_notifications_enabled AS "emailNotificationsEnabled",
                 sms_notifications_enabled AS "smsNotificationsEnabled",
                 whatsapp_notifications_enabled AS "whatsappNotificationsEnabled"`,
      [
        d.libraryName ?? null, d.address ?? null, d.openingTime ?? null, d.closingTime ?? null,
        d.fineGracePeriodDays ?? null, d.maxRenewals ?? null,
        d.emailNotificationsEnabled ?? null, d.smsNotificationsEnabled ?? null, d.whatsappNotificationsEnabled ?? null,
        req.tenantId
      ]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Settings not found for this tenant' });
    }

    await logAction({
      tenantId: req.tenantId, userId: req.user.userId, action: 'SETTINGS_UPDATE',
      resourceType: 'tenant_settings', resourceId: req.tenantId, details: d, ipAddress: req.ip
    });

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Update settings error:', err);
    res.status(500).json({ error: 'Internal server error while updating settings' });
  }
});

// POST /api/settings/holidays — add a holiday to the calendar
router.post('/holidays', requirePermission('TENANT_SETTINGS_MANAGE'), async (req, res) => {
  const body = {
    date: req.body?.date,
    name: req.body?.name || req.body?.description
  };
  const parsed = holidaySchema.safeParse(body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten().fieldErrors });
  }
  try {
    const result = await pool.query(
      `UPDATE tenant_settings
       SET holidays = holidays || $1::jsonb, updated_at = CURRENT_TIMESTAMP
       WHERE tenant_id = $2
       RETURNING holidays`,
      [JSON.stringify([parsed.data]), req.tenantId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Settings not found for this tenant' });
    }
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Add holiday error:', err);
    res.status(500).json({ error: 'Internal server error while adding holiday' });
  }
});

// DELETE /api/settings/holidays/:date — remove a holiday by date (YYYY-MM-DD)
router.delete('/holidays/:date', requirePermission('TENANT_SETTINGS_MANAGE'), async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE tenant_settings
       SET holidays = (
         SELECT COALESCE(jsonb_agg(h), '[]'::jsonb)
         FROM jsonb_array_elements(holidays) h
         WHERE h->>'date' != $1
       ), updated_at = CURRENT_TIMESTAMP
       WHERE tenant_id = $2
       RETURNING holidays`,
      [req.params.date, req.tenantId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Settings not found for this tenant' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Remove holiday error:', err);
    res.status(500).json({ error: 'Internal server error while removing holiday' });
  }
});

// ---------- Membership Plans (fine rules / borrow limits live here) ----------

// GET /api/settings/membership-plans
router.get('/membership-plans', requirePermission('MEMBERSHIP_MANAGE'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, max_books_allowed AS "maxBooksAllowed", max_borrow_days AS "maxBorrowDays",
              fine_per_day AS "finePerDay", monthly_fee AS "monthlyFee", created_at AS "createdAt"
       FROM membership_plans WHERE tenant_id = $1 ORDER BY created_at ASC`,
      [req.tenantId]
    );
    res.json(result.rows.map(r => ({
      ...r,
      finePerDay: parseFloat(r.finePerDay),
      monthlyFee: parseFloat(r.monthlyFee)
    })));
  } catch (err) {
    console.error('List membership plans error:', err);
    res.status(500).json({ error: 'Internal server error while listing membership plans' });
  }
});

// POST /api/settings/membership-plans
router.post('/membership-plans', requirePermission('MEMBERSHIP_MANAGE'), async (req, res) => {
  const parsed = planSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten().fieldErrors });
  }
  const d = parsed.data;
  try {
    const result = await pool.query(
      `INSERT INTO membership_plans (tenant_id, name, max_books_allowed, max_borrow_days, fine_per_day, monthly_fee)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, max_books_allowed AS "maxBooksAllowed", max_borrow_days AS "maxBorrowDays",
                 fine_per_day AS "finePerDay", monthly_fee AS "monthlyFee"`,
      [req.tenantId, d.name, d.maxBooksAllowed, d.maxBorrowDays, d.finePerDay, d.monthlyFee]
    );

    await logAction({
      tenantId: req.tenantId, userId: req.user.userId, action: 'MEMBERSHIP_PLAN_CREATE',
      resourceType: 'membership_plans', resourceId: result.rows[0].id, details: d, ipAddress: req.ip
    });

    res.status(201).json({ ...result.rows[0], finePerDay: parseFloat(result.rows[0].finePerDay), monthlyFee: parseFloat(result.rows[0].monthlyFee) });
  } catch (err) {
    console.error('Create membership plan error:', err);
    res.status(500).json({ error: 'Internal server error while creating membership plan' });
  }
});

// PUT /api/settings/membership-plans/:id
router.put('/membership-plans/:id', requirePermission('MEMBERSHIP_MANAGE'), async (req, res) => {
  const parsed = planSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten().fieldErrors });
  }
  const d = parsed.data;
  try {
    const result = await pool.query(
      `UPDATE membership_plans
       SET name = $1, max_books_allowed = $2, max_borrow_days = $3, fine_per_day = $4, monthly_fee = $5
       WHERE id = $6 AND tenant_id = $7
       RETURNING id, name, max_books_allowed AS "maxBooksAllowed", max_borrow_days AS "maxBorrowDays",
                 fine_per_day AS "finePerDay", monthly_fee AS "monthlyFee"`,
      [d.name, d.maxBooksAllowed, d.maxBorrowDays, d.finePerDay, d.monthlyFee, req.params.id, req.tenantId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Membership plan not found' });
    }

    await logAction({
      tenantId: req.tenantId, userId: req.user.userId, action: 'MEMBERSHIP_PLAN_UPDATE',
      resourceType: 'membership_plans', resourceId: req.params.id, details: d, ipAddress: req.ip
    });

    res.json({ ...result.rows[0], finePerDay: parseFloat(result.rows[0].finePerDay), monthlyFee: parseFloat(result.rows[0].monthlyFee) });
  } catch (err) {
    console.error('Update membership plan error:', err);
    res.status(500).json({ error: 'Internal server error while updating membership plan' });
  }
});

// DELETE /api/settings/membership-plans/:id — blocked if members are currently on this plan
router.delete('/membership-plans/:id', requirePermission('MEMBERSHIP_MANAGE'), async (req, res) => {
  try {
    const usageCheck = await pool.query(
      `SELECT COUNT(*) AS count FROM users WHERE membership_plan_id = $1 AND tenant_id = $2 AND is_active = true`,
      [req.params.id, req.tenantId]
    );
    if (parseInt(usageCheck.rows[0].count) > 0) {
      return res.status(409).json({ error: 'Cannot delete a plan that members are currently enrolled in. Move those members to a different plan first.' });
    }

    const result = await pool.query(
      `DELETE FROM membership_plans WHERE id = $1 AND tenant_id = $2 RETURNING id`,
      [req.params.id, req.tenantId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Membership plan not found' });
    }

    await logAction({
      tenantId: req.tenantId, userId: req.user.userId, action: 'MEMBERSHIP_PLAN_DELETE',
      resourceType: 'membership_plans', resourceId: req.params.id, details: {}, ipAddress: req.ip
    });

    res.json({ id: req.params.id, deleted: true });
  } catch (err) {
    console.error('Delete membership plan error:', err);
    res.status(500).json({ error: 'Internal server error while deleting membership plan' });
  }
});

module.exports = router;
