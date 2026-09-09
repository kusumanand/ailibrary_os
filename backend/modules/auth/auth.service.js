const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const authRepository = require('./auth.repository');
const {
  generateTokens,
  storeRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken,
  SUBSCRIPTION_FEATURE_FLAGS,
  REFRESH_SECRET
} = require('../../middleware/auth');
const { PLAN_FEATURE_FLAGS } = require('../../middleware/rbac');
const { logAction } = require('../../utils/audit');

/**
 * Auth Service
 * Single Responsibility: Business logic, token orchestration, password hashing/validation, security audit logging.
 */
class AuthService {
  async login({ email, password, ipAddress }) {
    const dbUser = await authRepository.findUserForLogin(email);
    if (!dbUser) {
      return { error: 'Invalid email or password', status: 401 };
    }

    const passwordMatches = await bcrypt.compare(password, dbUser.password_hash);
    if (!passwordMatches) {
      return { error: 'Invalid email or password', status: 401 };
    }

    if (dbUser.account_status === 'PENDING_PAYMENT' || !dbUser.is_active) {
      return {
        code: 'ACCOUNT_PENDING_PAYMENT',
        error: 'Your registration is pending payment. Please complete payment to activate your membership.',
        userId: dbUser.id,
        tenantId: dbUser.tenant_id,
        subdomain: dbUser.subdomain,
        status: 403
      };
    }

    const user = {
      id: dbUser.id,
      tenant_id: dbUser.tenant_id,
      branch_id: dbUser.branch_id || null,
      email: dbUser.email,
      full_name: dbUser.full_name,
      role: dbUser.role,
      subscription_tier: dbUser.subscription_tier || 'basic',
      tenant_name: dbUser.tenant_name || 'Platform Admin',
      subdomain: dbUser.subdomain || 'platform'
    };

    const tokens = generateTokens(user);
    await storeRefreshToken(user.id, user.tenant_id, tokens.refreshToken, new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));

    await logAction({
      tenantId: user.tenant_id,
      userId: user.id,
      action: 'LOGIN',
      resourceType: 'users',
      resourceId: user.id,
      details: {},
      ipAddress
    });

    const activeTier = (user.subscription_tier || 'basic').toLowerCase();
    const flags = Array.from(PLAN_FEATURE_FLAGS[activeTier] || PLAN_FEATURE_FLAGS.basic);

    return {
      user,
      tokens,
      featureFlags: flags
    };
  }

  async registerTenant({ orgName, subdomain, adminName, adminEmail, password, tier, ipAddress }) {
    const maxBranches = tier === 'basic' ? 1 : tier === 'standard' ? 5 : 999;
    const cleanSubdomain = subdomain.toLowerCase().replace(/[^a-z0-9]/g, '');

    const passwordHash = await bcrypt.hash(password, 10);
    const { tenant, dbUser } = await authRepository.createTenantWithBranchAndAdmin({
      orgName,
      cleanSubdomain,
      tier,
      maxBranches,
      adminName,
      adminEmail,
      passwordHash
    });

    const tokens = generateTokens({ ...dbUser, subscription_tier: tier });
    await storeRefreshToken(dbUser.id, dbUser.tenant_id, tokens.refreshToken, new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));

    await logAction({
      tenantId: dbUser.tenant_id,
      userId: dbUser.id,
      action: 'TENANT_REGISTER',
      resourceType: 'tenants',
      resourceId: tenant.id,
      details: { email: adminEmail, tier },
      ipAddress
    });

    return {
      user: { ...dbUser, branch_id: dbUser.branch_id || null, subscription_tier: tier, tenant_name: tenant.name, subdomain: tenant.subdomain },
      tokens
    };
  }

  async refreshToken(refreshToken) {
    const decoded = jwt.verify(refreshToken, REFRESH_SECRET);
    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');

    const refreshTokenRow = await authRepository.findValidRefreshToken(tokenHash, decoded.userId, decoded.tenantId);
    if (!refreshTokenRow) {
      return { error: 'Invalid or expired refresh token', status: 401 };
    }

    const dbUser = await authRepository.findActiveUserById(decoded.userId);
    if (!dbUser) {
      return { error: 'User no longer exists or access has been revoked', status: 401 };
    }

    const user = {
      id: dbUser.id,
      tenant_id: dbUser.tenant_id,
      branch_id: dbUser.branch_id || null,
      email: dbUser.email,
      full_name: dbUser.full_name,
      role: dbUser.role,
      subscription_tier: dbUser.subscription_tier,
      tenant_name: dbUser.tenant_name,
      subdomain: dbUser.subdomain
    };

    const tokens = generateTokens(user);
    await storeRefreshToken(user.id, user.tenant_id, tokens.refreshToken, new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));

    if (refreshTokenRow && refreshTokenRow.id) {
      await rotateRefreshToken(refreshToken, tokens.refreshToken);
    }

    return {
      user,
      tokens,
      featureFlags: SUBSCRIPTION_FEATURE_FLAGS[user.subscription_tier]
    };
  }

  async logout(refreshToken, ipAddress) {
    const decoded = jwt.verify(refreshToken, REFRESH_SECRET);
    await revokeRefreshToken(refreshToken);

    await logAction({
      tenantId: decoded.tenantId,
      userId: decoded.userId,
      action: 'LOGOUT',
      resourceType: 'users',
      resourceId: decoded.userId,
      details: {},
      ipAddress
    });

    return { success: true };
  }

  async registerMember({ fullName, email, password, phoneNumber, address, city, state, pincode, academicAffiliation, tenantId, subdomain }) {
    const cleanEmail = email.trim().toLowerCase();
    const resolvedTenantId = await authRepository.resolveTenantId(tenantId, subdomain);
    if (!resolvedTenantId) {
      return { code: 'TENANT_NOT_FOUND', error: 'Library workspace not found.', status: 400 };
    }

    const paymentService = require('../../services/paymentService');
    const passwordHash = await bcrypt.hash(password, 10);

    const result = await paymentService.registerPendingMember({
      tenantId: resolvedTenantId,
      fullName: fullName.trim(),
      email: cleanEmail,
      phoneNumber: phoneNumber ? phoneNumber.trim() : null,
      passwordHash,
      address,
      city,
      state,
      pincode,
      academicAffiliation
    });

    return {
      success: true,
      status: 'PENDING_PAYMENT',
      nextStep: 'PLAN_SELECTION',
      userId: result.userId,
      tenantId: resolvedTenantId,
      message: 'Pending registration created. Please select a membership plan to complete activation.'
    };
  }

  async forgotPassword(email, ipAddress) {
    const cleanEmail = email.trim().toLowerCase();
    const user = await authRepository.findActiveUserByEmail(cleanEmail);

    if (user) {
      const resetToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

      await authRepository.createPasswordResetToken(user.id, tokenHash, expiresAt);

      const communicationService = require('../../services/communicationService');
      communicationService.emitEvent('PASSWORD_RESET_REQUESTED', {
        tenantId: user.tenant_id,
        userId: user.id,
        recipientEmail: cleanEmail,
        eventId: `evt_pwd_reset_${Date.now()}`,
        category: 'security',
        priority: 'high',
        variables: {
          reset_link: `http://localhost:3000/reset-password?token=${resetToken}`
        }
      });

      await logAction({
        tenantId: user.tenant_id,
        userId: user.id,
        action: 'FORGOT_PASSWORD_REQUESTED',
        resourceType: 'users',
        resourceId: user.id,
        details: { email: cleanEmail },
        ipAddress
      });
    }

    return {
      success: true,
      message: 'If this email address is registered, password reset instructions have been dispatched.'
    };
  }

  async resetPassword(token, password, ipAddress) {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const resetRecord = await authRepository.findValidPasswordResetToken(tokenHash);
    if (!resetRecord) {
      return { error: 'Invalid or expired password reset token', status: 400 };
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await authRepository.resetPasswordTx({
      userId: resetRecord.user_id,
      passwordHash,
      tokenId: resetRecord.id
    });

    const communicationService = require('../../services/communicationService');
    communicationService.emitEvent('ACCOUNT_SECURITY_ALERT', {
      tenantId: resetRecord.tenant_id,
      userId: resetRecord.user_id,
      recipientEmail: resetRecord.email,
      eventId: `evt_pwd_changed_${Date.now()}`,
      category: 'security',
      priority: 'high',
      variables: {
        security_event_title: 'Password Changed Successfully',
        security_event_description: 'Your account password was changed.',
        ip_address: ipAddress || 'Local',
        timestamp: new Date().toISOString()
      }
    });

    await logAction({
      tenantId: resetRecord.tenant_id,
      userId: resetRecord.user_id,
      action: 'PASSWORD_RESET_SUCCESS',
      resourceType: 'users',
      resourceId: resetRecord.user_id,
      details: { email: resetRecord.email },
      ipAddress
    });

    return {
      success: true,
      message: 'Password updated successfully. You can now log in with your new password.'
    };
  }

  getSubscriptionTiers() {
    return SUBSCRIPTION_FEATURE_FLAGS;
  }

  async getMe(userId) {
    const user = await authRepository.findUserById(userId);
    if (!user) return null;
    return {
      id: user.id,
      tenantId: user.tenant_id,
      branchId: user.branch_id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
      subscriptionTier: user.subscription_tier || 'basic',
      tenantName: user.tenant_name || 'Platform Admin',
      subdomain: user.subdomain || 'platform'
    };
  }
}

module.exports = new AuthService();
