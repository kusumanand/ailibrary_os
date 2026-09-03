const bcrypt = require('bcryptjs');
const paymentService = require('../../services/paymentService');
const paymentsRepository = require('./payments.repository');

/**
 * Payments Controller
 * Single Responsibility: HTTP extraction, validation, and responses for payment transactions and gateways.
 */
class PaymentsController {
  async registerInit(req, res, next) {
    try {
      const {
        tenantId,
        subdomain,
        fullName,
        email,
        phoneNumber,
        password,
        address,
        city,
        state,
        pincode,
        academicAffiliation
      } = req.body;

      if (!fullName || !email || !password) {
        return res.status(400).json({ code: 'VALIDATION_ERROR', error: 'Full name, email, and password are required.' });
      }

      if (password.length < 6) {
        return res.status(400).json({ code: 'VALIDATION_ERROR', error: 'Password must be at least 6 characters long.' });
      }

      let resolvedTenantId = tenantId;
      if (!resolvedTenantId) {
        resolvedTenantId = await paymentsRepository.resolveTenantId(subdomain, true);
      }

      if (!resolvedTenantId) {
        return res.status(400).json({ code: 'TENANT_NOT_FOUND', error: 'Library workspace not found.' });
      }

      const passwordHash = await bcrypt.hash(password, 10);

      const result = await paymentService.registerPendingMember({
        tenantId: resolvedTenantId,
        fullName,
        email,
        phoneNumber,
        passwordHash,
        address,
        city,
        state,
        pincode,
        academicAffiliation
      });

      res.status(201).json({
        success: true,
        status: 'PENDING_PAYMENT',
        nextStep: 'PLAN_SELECTION',
        message: 'Pending registration created. Please select a membership plan to complete activation.',
        userId: result.userId,
        tenantId: resolvedTenantId
      });
    } catch (err) {
      if (err.status) {
        return res.status(err.status).json({ code: err.code, error: err.message });
      }
      next(err);
    }
  }

  async getPlans(req, res, next) {
    try {
      const { tenantId, subdomain } = req.query;
      let targetTenantId = tenantId;

      if (!targetTenantId) {
        targetTenantId = await paymentsRepository.resolveTenantId(subdomain, true);
      }

      const plans = await paymentsRepository.getActivePlans(targetTenantId);

      res.json({
        plans,
        tenantId: targetTenantId
      });
    } catch (err) {
      next(err);
    }
  }

  async createOrder(req, res, next) {
    try {
      const { userId, tenantId, planId, notes } = req.body;
      if (!userId || !tenantId || !planId) {
        return res.status(400).json({ code: 'VALIDATION_ERROR', error: 'userId, tenantId, and planId are required.' });
      }

      const orderData = await paymentService.createPaymentOrder({
        userId,
        tenantId,
        planId,
        notes
      });

      res.status(201).json(orderData);
    } catch (err) {
      if (err.status) {
        return res.status(err.status).json({ code: err.code, error: err.message });
      }
      next(err);
    }
  }

  async verify(req, res, next) {
    try {
      const { paymentId, gatewayOrderId, gatewayPaymentId, gatewaySignature } = req.body;
      if (!gatewayOrderId || !gatewayPaymentId || !gatewaySignature) {
        return res.status(400).json({
          code: 'VALIDATION_ERROR',
          error: 'gatewayOrderId, gatewayPaymentId, and gatewaySignature are required.'
        });
      }

      const result = await paymentService.verifyPayment({
        paymentId,
        gatewayOrderId,
        gatewayPaymentId,
        gatewaySignature,
        ipAddress: req.ip
      });

      res.json(result);
    } catch (err) {
      if (err.status) {
        return res.status(err.status).json({ code: err.code, error: err.message });
      }
      next(err);
    }
  }

  async retry(req, res, next) {
    try {
      const { paymentId, tenantId, userId } = req.body;
      if (!paymentId || !tenantId) {
        return res.status(400).json({ code: 'VALIDATION_ERROR', error: 'paymentId and tenantId are required.' });
      }

      const freshOrder = await paymentService.retryPayment({
        paymentId,
        userId,
        tenantId
      });

      res.status(201).json(freshOrder);
    } catch (err) {
      if (err.status) {
        return res.status(err.status).json({ code: err.code, error: err.message });
      }
      next(err);
    }
  }

  async cancel(req, res, next) {
    try {
      const { paymentId, orderId } = req.body;
      await paymentsRepository.cancelPendingPayment(paymentId, orderId);
      res.json({ message: 'Payment cancelled successfully. Registration remains pending.' });
    } catch (err) {
      next(err);
    }
  }

  async webhook(req, res, next) {
    try {
      const signature = req.headers['x-razorpay-signature'] || req.headers['x-gateway-signature'];
      const event = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;

      const result = await paymentService.processWebhook({
        rawBody: req.body,
        signature,
        event,
        ipAddress: req.ip
      });

      res.json({ status: 'ok', ...result });
    } catch (err) {
      if (err.status) {
        return res.status(err.status).json({ code: err.code, error: err.message });
      }
      next(err);
    }
  }

  async getHistory(req, res, next) {
    try {
      const history = await paymentService.getUserPaymentHistory({
        userId: req.user.userId || req.user.id,
        tenantId: req.tenantId
      });
      res.json({ payments: history });
    } catch (err) {
      next(err);
    }
  }

  async getAdminAll(req, res, next) {
    try {
      const isSuperAdmin = req.user && req.user.role === 'super_admin';
      const { page, limit, status } = req.query;

      const data = await paymentService.getAdminPayments({
        tenantId: req.tenantId,
        page,
        limit,
        status,
        isSuperAdmin
      });

      res.json(data);
    } catch (err) {
      next(err);
    }
  }

  async getReceipt(req, res, next) {
    try {
      const isSuperAdmin = req.user && req.user.role === 'super_admin';
      const userId = req.user.userId || req.user.id;
      const userRole = req.user?.role;

      const payment = await paymentsRepository.getReceiptById(req.params.id, isSuperAdmin, req.tenantId, userId, userRole);
      if (!payment) {
        return res.status(404).json({ error: 'Receipt not found.' });
      }

      res.json({ payment });
    } catch (err) {
      next(err);
    }
  }

  async initiateTenant(req, res, next) {
    try {
      const { orgName, subdomain, adminName, adminEmail, password, tier = 'basic' } = req.body;

      if (!orgName || !subdomain || !adminName || !adminEmail || !password) {
        return res.status(400).json({
          code: 'VALIDATION_ERROR',
          error: 'orgName, subdomain, adminName, adminEmail, and password are required.'
        });
      }

      const passwordHash = await bcrypt.hash(password, 10);

      const orderData = await paymentService.createTenantPaymentOrder({
        orgName,
        subdomain,
        adminName,
        adminEmail,
        passwordHash,
        tier
      });

      res.status(201).json(orderData);
    } catch (err) {
      if (err.status) {
        return res.status(err.status).json({ code: err.code, error: err.message });
      }
      next(err);
    }
  }

  async verifyTenant(req, res, next) {
    try {
      const { paymentId, gatewayOrderId, gatewayPaymentId, gatewaySignature } = req.body;

      if (!gatewayOrderId || !gatewayPaymentId || !gatewaySignature) {
        return res.status(400).json({
          code: 'VALIDATION_ERROR',
          error: 'gatewayOrderId, gatewayPaymentId, and gatewaySignature are required.'
        });
      }

      const result = await paymentService.verifyTenantPayment({
        paymentId,
        gatewayOrderId,
        gatewayPaymentId,
        gatewaySignature,
        ipAddress: req.ip
      });

      res.json(result);
    } catch (err) {
      if (err.status) {
        return res.status(err.status).json({ code: err.code, error: err.message });
      }
      next(err);
    }
  }
}

module.exports = new PaymentsController();
