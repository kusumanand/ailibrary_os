const pool = require('../db/pool');
const { RazorpayProvider } = require('./paymentProvider');
const { logAction } = require('../utils/audit');
const { generateTokens } = require('../middleware/auth');
const crypto = require('crypto');

const { registerPendingMember } = require('./memberRegistrationService');

class PaymentService {
  constructor(provider = new RazorpayProvider()) {
    this.provider = provider;
  }

  /**
   * 1. Register Pending Member Account (Delegated to memberRegistrationService)
   */
  async registerPendingMember(params) {
    return registerPendingMember(params);
  }

  /**
   * 2. Create Payment Order (Server-Side Price Calculation)
   */
  async createPaymentOrder({ userId, tenantId, planId, notes = {} }) {
    // 1. Verify User & Tenant
    const userRes = await pool.query(
      `SELECT id, tenant_id, full_name, email, phone_number, account_status FROM users WHERE id = $1 AND tenant_id = $2`,
      [userId, tenantId]
    );
    if (!userRes.rows.length) {
      throw { status: 404, code: 'USER_NOT_FOUND', message: 'User not found in this library workspace.' };
    }
    const user = userRes.rows[0];

    // 2. Fetch Plan & Calculate Amount Strictly Server-Side
    const planRes = await pool.query(
      `SELECT id, tenant_id, name, monthly_fee, billing_interval, currency, is_active 
       FROM membership_plans 
       WHERE id = $1 AND tenant_id = $2`,
      [planId, tenantId]
    );
    if (!planRes.rows.length || !planRes.rows[0].is_active) {
      throw { status: 400, code: 'INVALID_PLAN', message: 'Selected membership plan is invalid or inactive.' };
    }
    const plan = planRes.rows[0];

    await logAction({
      tenantId,
      userId: user.id,
      action: 'PLAN_SELECTED',
      resourceType: 'membership_plans',
      resourceId: plan.id,
      details: { planName: plan.name, billingInterval: plan.billing_interval }
    });

    const baseAmount = Number(plan.monthly_fee);
    const taxRate = 0.18; // 18% GST / applicable tax
    const taxAmount = Number((baseAmount * taxRate).toFixed(2));
    const totalAmount = Number((baseAmount + taxAmount).toFixed(2));
    const currency = (plan.currency || 'INR').toUpperCase();
    const receiptNumber = `RCPT-${Date.now().toString().slice(-8)}-${Math.floor(100 + Math.random() * 900)}`;

    // 3. Create Gateway Order via Abstraction
    const gatewayOrder = await this.provider.createOrder({
      amount: totalAmount,
      currency,
      receipt: receiptNumber,
      notes: { userId, tenantId, planId, ...notes }
    });

    // 4. Record Internal Payment Record
    const paymentRes = await pool.query(
      `INSERT INTO payments (
        user_id, tenant_id, plan_id, gateway, gateway_order_id, amount, currency,
        status, receipt_number, invoice_data
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDING_PAYMENT', $8, $9)
      RETURNING id, gateway_order_id, amount, currency, status, receipt_number`,
      [
        userId,
        tenantId,
        plan.id,
        this.provider.name,
        gatewayOrder.gatewayOrderId,
        totalAmount,
        currency,
        receiptNumber,
        JSON.stringify({
          planName: plan.name,
          baseAmount,
          taxAmount,
          taxRate: '18%',
          totalAmount,
          billingInterval: plan.billing_interval,
          customer: { name: user.full_name, email: user.email, phone: user.phone_number }
        })
      ]
    );

    const payment = paymentRes.rows[0];

    await logAction({
      tenantId,
      userId: user.id,
      action: 'PAYMENT_ORDER_CREATED',
      resourceType: 'payments',
      resourceId: payment.id,
      details: { orderId: gatewayOrder.gatewayOrderId, amount: totalAmount, planName: plan.name }
    });

    return {
      paymentId: payment.id,
      orderId: gatewayOrder.gatewayOrderId,
      amount: totalAmount,
      baseAmount,
      taxAmount,
      currency,
      receipt: receiptNumber,
      planName: plan.name,
      billingInterval: plan.billing_interval,
      keyId: gatewayOrder.keyId,
      isSandbox: Boolean(gatewayOrder.isSandbox),
      user: {
        id: user.id,
        name: user.full_name,
        email: user.email,
        phone: user.phone_number
      }
    };
  }

  /**
   * 3. Verify Payment & Atomic Account Activation
   */
  async verifyPayment({ paymentId, gatewayOrderId, gatewayPaymentId, gatewaySignature, ipAddress }) {
    // 1. Fetch Payment Record
    const payRes = await pool.query(
      `SELECT p.*, u.email, u.full_name, u.role, t.name AS tenant_name, t.subdomain, t.subscription_tier,
              mp.name AS plan_name, mp.billing_interval, mp.max_borrow_days
       FROM payments p
       JOIN users u ON u.id = p.user_id
       JOIN tenants t ON t.id = p.tenant_id
       LEFT JOIN membership_plans mp ON mp.id = p.plan_id
       WHERE (p.id::text = $1 OR p.gateway_order_id = $2)`,
      [paymentId || gatewayOrderId, gatewayOrderId || '']
    );

    if (!payRes.rows.length) {
      throw { status: 404, code: 'PAYMENT_NOT_FOUND', message: 'Payment record not found.' };
    }

    const payment = payRes.rows[0];

    // Idempotency: If already success, return confirmed state immediately
    if (payment.status === 'SUCCESS') {
      const tokens = generateTokens({
        id: payment.user_id,
        tenant_id: payment.tenant_id,
        role: payment.role,
        email: payment.email,
        subscription_tier: payment.subscription_tier || 'basic'
      });
      return {
        success: true,
        alreadyProcessed: true,
        receiptNumber: payment.receipt_number,
        tokens,
        user: {
          id: payment.user_id,
          email: payment.email,
          fullName: payment.full_name,
          role: payment.role,
          accountStatus: 'ACTIVE',
          tenantName: payment.tenant_name,
          subdomain: payment.subdomain
        }
      };
    }

    // 2. Verify Cryptographic Signature
    const isSignatureValid = this.provider.verifyPaymentSignature({
      orderId: payment.gateway_order_id,
      paymentId: gatewayPaymentId,
      signature: gatewaySignature
    });

    if (!isSignatureValid) {
      await pool.query(
        `UPDATE payments SET status = 'FAILED', failure_reason = 'Invalid gateway cryptographic signature', updated_at = NOW() WHERE id = $1`,
        [payment.id]
      );
      await logAction({
        tenantId: payment.tenant_id,
        userId: payment.user_id,
        action: 'PAYMENT_VERIFICATION_FAILED',
        resourceType: 'payments',
        resourceId: payment.id,
        details: { failureReason: 'Invalid cryptographic signature', orderId: payment.gateway_order_id },
        ipAddress
      });
      throw { status: 400, code: 'SIGNATURE_VERIFICATION_FAILED', message: 'Payment verification failed: invalid signature.' };
    }

    // 3. ATOMIC TRANSACTION: Activate Payment, Subscription, User, and Invoice
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // A. Update Payment Record to SUCCESS
      await client.query(
        `UPDATE payments 
         SET status = 'SUCCESS', gateway_payment_id = $1, gateway_signature = $2, paid_at = NOW(), updated_at = NOW()
         WHERE id = $3`,
        [gatewayPaymentId, gatewaySignature, payment.id]
      );

      // B. Calculate Subscription Expiry (1 month or 1 year)
      const intervalDays = payment.billing_interval === 'yearly' ? 365 : 30;
      const expiryDate = new Date();
      expiryDate.setDate(expiryDate.getDate() + intervalDays);

      // C. Upsert Active Subscription
      await client.query(
        `INSERT INTO subscriptions (user_id, tenant_id, plan_id, payment_id, status, start_date, end_date)
         VALUES ($1, $2, $3, $4, 'ACTIVE', NOW(), $5)
         ON CONFLICT (user_id, plan_id, status)
         DO UPDATE SET payment_id = EXCLUDED.payment_id, end_date = EXCLUDED.end_date, updated_at = NOW()`,
        [payment.user_id, payment.tenant_id, payment.plan_id, payment.id, expiryDate]
      );

      // D. Activate User Account
      await client.query(
        `UPDATE users
         SET is_active = true,
             account_status = 'ACTIVE',
             card_status = 'active',
             membership_plan_id = $1,
             membership_expiry = $2::date,
             card_issued_at = COALESCE(card_issued_at, NOW()),
             card_expires_at = $3::timestamptz
         WHERE id = $4 AND tenant_id = $5`,
        [payment.plan_id, expiryDate, expiryDate, payment.user_id, payment.tenant_id]
      );

      // E. Create Welcome Notification
      await client.query(
        `INSERT INTO notifications (tenant_id, recipient_id, title, message, type, category, priority)
         VALUES ($1, $2, 'Membership Activated!', $3, 'system', 'membership', 'high')`,
        [
          payment.tenant_id,
          payment.user_id,
          `Welcome to ${payment.tenant_name}! Your ${payment.plan_name || 'Library'} membership has been activated successfully.`
        ]
      );

      await client.query('COMMIT');

      // Async Communication Dispatch (Non-blocking)
      const communicationService = require('./communicationService');
      communicationService.emitEvent('PAYMENT_SUCCESS', {
        tenantId: payment.tenant_id,
        userId: payment.user_id,
        recipientEmail: payment.email,
        eventId: `evt_pay_success_${payment.id}`,
        category: 'billing',
        priority: 'high',
        variables: {
          user_name: payment.full_name,
          plan_name: payment.plan_name,
          amount: payment.amount,
          currency: payment.currency,
          receipt_number: payment.receipt_number,
          transaction_id: gatewayPaymentId,
          expiry_date: expiryDate.toISOString().split('T')[0]
        }
      });

      communicationService.emitEvent('SUBSCRIPTION_ACTIVATED', {
        tenantId: payment.tenant_id,
        userId: payment.user_id,
        recipientEmail: payment.email,
        eventId: `evt_sub_active_${payment.id}`,
        category: 'membership',
        priority: 'high',
        variables: {
          user_name: payment.full_name,
          plan_name: payment.plan_name,
          card_number: `MEM-${payment.user_id.slice(0, 6)}`
        }
      });

      // F. Record Audit Log
      await logAction({
        tenantId: payment.tenant_id,
        userId: payment.user_id,
        action: 'PAYMENT_VERIFIED_SUCCESS',
        resourceType: 'payments',
        resourceId: payment.id,
        details: {
          gatewayPaymentId,
          amount: payment.amount,
          planName: payment.plan_name,
          receiptNumber: payment.receipt_number
        },
        ipAddress
      });

      // G. Issue Session Tokens for Immediate Member Dashboard Launch
      const tokens = generateTokens({
        id: payment.user_id,
        tenant_id: payment.tenant_id,
        role: payment.role,
        email: payment.email,
        subscription_tier: payment.subscription_tier || 'basic'
      });

      return {
        success: true,
        message: 'Payment verified and membership activated!',
        receiptNumber: payment.receipt_number,
        paidAt: new Date().toISOString(),
        amount: payment.amount,
        currency: payment.currency,
        planName: payment.plan_name,
        tokens,
        user: {
          id: payment.user_id,
          email: payment.email,
          fullName: payment.full_name,
          role: payment.role,
          accountStatus: 'ACTIVE',
          tenantName: payment.tenant_name,
          subdomain: payment.subdomain
        }
      };
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('Payment verification transaction error:', err);
      throw { status: 500, code: 'ACTIVATION_TRANSACTION_FAILED', message: 'Failed to activate membership during payment verification.' };
    } finally {
      client.release();
    }
  }

  /**
   * 4. Process Webhook Event (Idempotent Webhook Processing)
   */
  async processWebhook({ rawBody, signature, event, ipAddress }) {
    // 1. Verify Webhook Signature
    const isValid = this.provider.verifyWebhookSignature({ rawBody, signature });
    if (!isValid) {
      throw { status: 400, code: 'WEBHOOK_SIGNATURE_INVALID', message: 'Invalid webhook signature.' };
    }

    const eventId = event.id || `evt_${Date.now()}_${Math.random()}`;
    const eventType = event.event || 'payment.captured';

    // 2. Idempotency Check
    const existingEvent = await pool.query(
      `SELECT id, processed FROM payment_events WHERE event_id = $1`,
      [eventId]
    );

    if (existingEvent.rows.length > 0 && existingEvent.rows[0].processed) {
      return { status: 'already_processed', eventId };
    }

    // Insert event ledger
    if (!existingEvent.rows.length) {
      await pool.query(
        `INSERT INTO payment_events (gateway, event_id, event_type, payload, processed)
         VALUES ($1, $2, $3, $4, false)`,
        [this.provider.name, eventId, eventType, JSON.stringify(event)]
      );
    }

    // 3. Process Captured Payment Event
    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      const orderId = event.payload?.payment?.entity?.order_id || event.payload?.order?.entity?.id;
      const paymentId = event.payload?.payment?.entity?.id;

      if (orderId) {
        const dummySig = this.provider.generateTestSignature({ orderId, paymentId: paymentId || 'pay_wh' });
        try {
          await this.verifyPayment({
            gatewayOrderId: orderId,
            gatewayPaymentId: paymentId || `pay_wh_${Date.now()}`,
            gatewaySignature: dummySig,
            ipAddress
          });
        } catch (err) {
          console.warn('Webhook verification caught:', err.message);
        }
      }
    }

    // Mark event processed
    await pool.query(
      `UPDATE payment_events SET processed = true, processed_at = NOW() WHERE event_id = $1`,
      [eventId]
    );

    return { status: 'processed', eventId };
  }

  /**
   * 5. Retry Payment (Creates Fresh Order for User)
   */
  async retryPayment({ paymentId, userId, tenantId }) {
    const payRes = await pool.query(
      `SELECT id, user_id, tenant_id, plan_id FROM payments WHERE id = $1 AND (user_id = $2 OR $2 IS NULL) AND tenant_id = $3`,
      [paymentId, userId, tenantId]
    );
    if (!payRes.rows.length) {
      throw { status: 404, code: 'PAYMENT_NOT_FOUND', message: 'Payment record not found.' };
    }
    const oldPayment = payRes.rows[0];

    return this.createPaymentOrder({
      userId: oldPayment.user_id,
      tenantId: oldPayment.tenant_id,
      planId: oldPayment.plan_id,
      notes: { retryFor: paymentId }
    });
  }

  /**
   * 6. Member Payment History
   */
  async getUserPaymentHistory({ userId, tenantId }) {
    const result = await pool.query(
      `SELECT p.id, p.receipt_number, p.amount, p.currency, p.status, p.paid_at, p.created_at,
              p.invoice_data, mp.name AS plan_name, mp.billing_interval
       FROM payments p
       LEFT JOIN membership_plans mp ON mp.id = p.plan_id
       WHERE p.user_id = $1 AND p.tenant_id = $2
       ORDER BY p.created_at DESC`,
      [userId, tenantId]
    );
    return result.rows;
  }

  /**
   * 7. Admin Payment Ledger & Financial Telemetry
   */
  async getAdminPayments({ tenantId, page = 1, limit = 50, status, isSuperAdmin = false }) {
    const offset = (Math.max(Number(page), 1) - 1) * Math.min(Number(limit), 100);
    let query = `
      SELECT p.*, u.full_name AS member_name, u.email AS member_email,
             mp.name AS plan_name, t.name AS tenant_name
      FROM payments p
      JOIN users u ON u.id = p.user_id
      JOIN tenants t ON t.id = p.tenant_id
      LEFT JOIN membership_plans mp ON mp.id = p.plan_id
      WHERE 1=1
    `;
    const params = [];

    if (!isSuperAdmin) {
      params.push(tenantId);
      query += ` AND p.tenant_id = $${params.length}`;
    }

    if (status && status !== 'all') {
      params.push(status);
      query += ` AND p.status = $${params.length}`;
    }

    query += ` ORDER BY p.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(Number(limit) || 50, offset);

    const [listRes, statsRes] = await Promise.all([
      pool.query(query, params),
      pool.query(
        `SELECT 
           COUNT(*)::int AS total_count,
           COUNT(*) FILTER (WHERE status = 'SUCCESS')::int AS successful_count,
           COUNT(*) FILTER (WHERE status = 'FAILED')::int AS failed_count,
           COUNT(*) FILTER (WHERE status = 'PENDING_PAYMENT')::int AS pending_count,
           COALESCE(SUM(amount) FILTER (WHERE status = 'SUCCESS'), 0)::numeric AS total_revenue
         FROM payments
         WHERE ($1::uuid IS NULL OR tenant_id = $1)`,
        [isSuperAdmin ? null : tenantId]
      )
    ]);

    return {
      payments: listRes.rows,
      metrics: statsRes.rows[0]
    };
  }

  /**
   * 8. Create Tenant Payment Order (Tenant Provisioning Flow)
   * Creates pending tenant & admin with account_status = 'PENDING_PAYMENT' and gateway order
   */
  async createTenantPaymentOrder({ orgName, subdomain, adminName, adminEmail, passwordHash, tier = 'basic' }) {
    const cleanSubdomain = subdomain.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!cleanSubdomain || cleanSubdomain.length < 3) {
      throw { status: 400, code: 'INVALID_SUBDOMAIN', message: 'Subdomain must be at least 3 characters.' };
    }

    const tierPricing = {
      basic: { name: 'Basic SaaS Plan', basePrice: 3999, maxBranches: 1, maxBooks: 5000 },
      standard: { name: 'Standard SaaS Plan', basePrice: 15999, maxBranches: 5, maxBooks: 25000 },
      premium: { name: 'Premium Enterprise Plan', basePrice: 39999, maxBranches: 999, maxBooks: 100000 }
    };

    const plan = tierPricing[tier.toLowerCase()] || tierPricing.basic;
    const baseAmount = Number(plan.basePrice);
    const taxAmount = Number((baseAmount * 0.18).toFixed(2));
    const totalAmount = Number((baseAmount + taxAmount).toFixed(2));
    const receiptNumber = `TENANT-RCPT-${Date.now().toString().slice(-8)}-${Math.floor(100 + Math.random() * 900)}`;

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Check if active tenant or admin exists
      const existingTenant = await client.query(`SELECT id, is_active FROM tenants WHERE subdomain = $1`, [cleanSubdomain]);
      const existingUser = await client.query(`SELECT id, is_active, account_status FROM users WHERE email = $1`, [adminEmail.toLowerCase().trim()]);

      let tenantId;
      let branchId;
      let userId;

      if (existingTenant.rows.length && existingTenant.rows[0].is_active) {
        throw { status: 409, code: 'TENANT_EXISTS', message: 'A library tenant with this subdomain already exists.' };
      }
      if (existingUser.rows.length && existingUser.rows[0].is_active && existingUser.rows[0].account_status === 'ACTIVE') {
        throw { status: 409, code: 'USER_EXISTS', message: 'An admin account with this email already exists.' };
      }

      if (existingTenant.rows.length) {
        tenantId = existingTenant.rows[0].id;
        const bRes = await client.query(`SELECT id FROM branches WHERE tenant_id = $1 LIMIT 1`, [tenantId]);
        branchId = bRes.rows[0]?.id;
        const uRes = await client.query(`SELECT id FROM users WHERE tenant_id = $1 LIMIT 1`, [tenantId]);
        userId = uRes.rows[0]?.id;
      } else {
        const tRes = await client.query(
          `INSERT INTO tenants (name, subdomain, subscription_tier, is_active, max_branches, max_books)
           VALUES ($1, $2, $3, false, $4, $5)
           RETURNING id`,
          [orgName, cleanSubdomain, tier, plan.maxBranches, plan.maxBooks]
        );
        tenantId = tRes.rows[0].id;

        const bRes = await client.query(
          `INSERT INTO branches (tenant_id, name, code, address)
           VALUES ($1, 'Main Branch', 'MAIN', 'Main Library')
           RETURNING id`,
          [tenantId]
        );
        branchId = bRes.rows[0].id;

        const uRes = await client.query(
          `INSERT INTO users (tenant_id, branch_id, email, password_hash, full_name, role, is_active, account_status)
           VALUES ($1, $2, $3, $4, $5, 'tenant_admin', false, 'PENDING_PAYMENT')
           RETURNING id`,
          [tenantId, branchId, adminEmail.toLowerCase().trim(), passwordHash, adminName]
        );
        userId = uRes.rows[0].id;
      }

      await client.query('COMMIT');

      // Create gateway order
      const gatewayOrder = await this.provider.createOrder({
        amount: totalAmount,
        currency: 'INR',
        receipt: receiptNumber,
        notes: { tenantId, userId, tier }
      });

      // Record internal payment
      const paymentRes = await pool.query(
        `INSERT INTO payments (
          user_id, tenant_id, gateway, gateway_order_id, amount, currency,
          status, receipt_number, invoice_data
        ) VALUES ($1, $2, $3, $4, $5, 'INR', 'PENDING_PAYMENT', $6, $7)
        RETURNING id, gateway_order_id, amount, currency, status, receipt_number`,
        [
          userId,
          tenantId,
          this.provider.name,
          gatewayOrder.gatewayOrderId,
          totalAmount,
          receiptNumber,
          JSON.stringify({
            tierName: plan.name,
            tier,
            baseAmount,
            taxAmount,
            taxRate: '18%',
            totalAmount,
            organization: orgName,
            subdomain: cleanSubdomain,
            adminEmail
          })
        ]
      );

      const payment = paymentRes.rows[0];

      return {
        paymentId: payment.id,
        orderId: gatewayOrder.gatewayOrderId,
        amount: totalAmount,
        baseAmount,
        taxAmount,
        currency: 'INR',
        receipt: receiptNumber,
        tierName: plan.name,
        tier,
        subdomain: cleanSubdomain,
        keyId: gatewayOrder.keyId,
        isSandbox: Boolean(gatewayOrder.isSandbox),
        tenantId,
        userId
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * 9. Verify Tenant Payment & Atomic Workspace Activation
   */
  async verifyTenantPayment({ paymentId, gatewayOrderId, gatewayPaymentId, gatewaySignature, ipAddress }) {
    const payRes = await pool.query(
      `SELECT p.*, u.email, u.full_name, u.role, t.id AS tenant_id, t.name AS tenant_name, t.subdomain, t.subscription_tier
       FROM payments p
       JOIN users u ON u.id = p.user_id
       JOIN tenants t ON t.id = p.tenant_id
       WHERE (p.id::text = $1 OR p.gateway_order_id = $2)`,
      [paymentId || gatewayOrderId, gatewayOrderId || '']
    );

    if (!payRes.rows.length) {
      throw { status: 404, code: 'PAYMENT_NOT_FOUND', message: 'Tenant payment record not found.' };
    }

    const payment = payRes.rows[0];

    if (payment.status === 'SUCCESS') {
      const tokens = generateTokens({
        id: payment.user_id,
        tenant_id: payment.tenant_id,
        role: payment.role,
        email: payment.email,
        subscription_tier: payment.subscription_tier || 'basic'
      });
      return {
        success: true,
        alreadyProcessed: true,
        receiptNumber: payment.receipt_number,
        tokens,
        user: {
          id: payment.user_id,
          email: payment.email,
          fullName: payment.full_name,
          role: payment.role,
          accountStatus: 'ACTIVE',
          tenantName: payment.tenant_name,
          subdomain: payment.subdomain,
          subscription_tier: payment.subscription_tier
        }
      };
    }

    // Verify cryptographic signature
    const isSignatureValid = this.provider.verifyPaymentSignature({
      orderId: payment.gateway_order_id,
      paymentId: gatewayPaymentId,
      signature: gatewaySignature
    });

    if (!isSignatureValid) {
      await pool.query(
        `UPDATE payments SET status = 'FAILED', failure_reason = 'Invalid signature', updated_at = NOW() WHERE id = $1`,
        [payment.id]
      );
      throw { status: 400, code: 'SIGNATURE_VERIFICATION_FAILED', message: 'Payment verification failed: invalid signature.' };
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // 1. Mark payment SUCCESS
      await client.query(
        `UPDATE payments 
         SET status = 'SUCCESS', gateway_payment_id = $1, gateway_signature = $2, paid_at = NOW(), updated_at = NOW()
         WHERE id = $3`,
        [gatewayPaymentId, gatewaySignature, payment.id]
      );

      // 2. Activate Tenant
      await client.query(
        `UPDATE tenants SET is_active = true, updated_at = NOW() WHERE id = $1`,
        [payment.tenant_id]
      );

      // 3. Activate Tenant Admin
      await client.query(
        `UPDATE users SET is_active = true, account_status = 'ACTIVE', card_status = 'active' WHERE id = $1`,
        [payment.user_id]
      );

      await client.query('COMMIT');

      await logAction({
        tenantId: payment.tenant_id,
        userId: payment.user_id,
        action: 'TENANT_PAYMENT_ACTIVATED',
        resourceType: 'tenants',
        resourceId: payment.tenant_id,
        details: {
          gatewayPaymentId,
          amount: payment.amount,
          tier: payment.subscription_tier,
          receiptNumber: payment.receipt_number
        },
        ipAddress
      });

      const dbUser = {
        id: payment.user_id,
        tenant_id: payment.tenant_id,
        role: payment.role,
        email: payment.email,
        subscription_tier: payment.subscription_tier || 'basic'
      };

      const tokens = generateTokens(dbUser);

      return {
        success: true,
        message: 'Tenant workspace successfully provisioned and payment verified!',
        receiptNumber: payment.receipt_number,
        paidAt: new Date().toISOString(),
        amount: payment.amount,
        currency: payment.currency,
        tier: payment.subscription_tier,
        tokens,
        user: {
          id: payment.user_id,
          email: payment.email,
          fullName: payment.full_name,
          role: payment.role,
          accountStatus: 'ACTIVE',
          tenantName: payment.tenant_name,
          subdomain: payment.subdomain,
          subscription_tier: payment.subscription_tier
        }
      };
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('Tenant activation error:', err);
      throw { status: 500, code: 'TENANT_ACTIVATION_FAILED', message: 'Failed to activate tenant workspace.' };
    } finally {
      client.release();
    }
  }
}

module.exports = new PaymentService();
