const authService = require('./auth.service');

/**
 * Auth Controller
 * Single Responsibility: HTTP request handling, parameter extraction, and status code dispatch for authentication.
 */
class AuthController {
  async login(req, res) {
    const { email, password, tenantId, subdomain } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const resolvedTenantId = tenantId || req.headers['x-tenant-id'] || null;
    const resolvedSubdomain = subdomain || req.headers['x-subdomain'] || null;

    try {
      const result = await authService.login({
        email,
        password,
        tenantId: resolvedTenantId,
        subdomain: resolvedSubdomain,
        ipAddress: req.ip
      });
      if (result.error) {
        return res.status(result.status || 400).json(result);
      }
      res.json(result);
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({ error: 'Internal server error during login' });
    }
  }

  getSubscriptionTiers(req, res) {
    res.json(authService.getSubscriptionTiers());
  }

  async registerTenant(req, res) {
    const { orgName, subdomain, adminName, adminEmail, password, tier } = req.body;
    if (!orgName || !subdomain || !adminName || !adminEmail || !password || !tier) {
      return res.status(400).json({ error: 'orgName, subdomain, adminName, adminEmail, password, and tier are required' });
    }
    if (!['basic', 'standard', 'premium'].includes(tier)) {
      return res.status(400).json({ error: 'tier must be one of basic, standard, premium' });
    }

    const cleanSubdomain = subdomain.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!cleanSubdomain || cleanSubdomain.length < 3) {
      return res.status(400).json({ error: 'Subdomain must be at least 3 characters (letters/numbers only)' });
    }

    try {
      const result = await authService.registerTenant({
        orgName,
        subdomain,
        adminName,
        adminEmail,
        password,
        tier,
        ipAddress: req.ip
      });
      res.status(201).json(result);
    } catch (err) {
      if (err.code === '23505') {
        return res.status(409).json({ error: 'A tenant with this subdomain or an admin user with this email already exists' });
      }
      console.error('Register tenant error:', err);
      res.status(500).json({ error: 'Internal server error while registering tenant' });
    }
  }

  async refresh(req, res) {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: 'refreshToken is required' });
    }

    try {
      const result = await authService.refreshToken(refreshToken);
      if (result.error) {
        return res.status(result.status || 401).json({ error: result.error });
      }
      res.json(result);
    } catch (err) {
      if (err.name === 'TokenExpiredError' || err.name === 'JsonWebTokenError') {
        return res.status(401).json({ error: 'Invalid or expired refresh token' });
      }
      console.error('Refresh error:', err);
      res.status(500).json({ error: 'Internal server error during token refresh' });
    }
  }

  async logout(req, res) {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: 'refreshToken is required' });
    }

    try {
      const result = await authService.logout(refreshToken, req.ip);
      res.json(result);
    } catch (err) {
      if (err.name === 'TokenExpiredError' || err.name === 'JsonWebTokenError') {
        return res.status(401).json({ error: 'Invalid or expired refresh token' });
      }
      console.error('Logout error:', err);
      res.status(500).json({ error: 'Internal server error during logout' });
    }
  }

  async registerMember(req, res) {
    try {
      const {
        fullName,
        email,
        password,
        phoneNumber,
        address,
        city,
        state,
        pincode,
        academicAffiliation,
        tenantId,
        subdomain
      } = req.body || {};

      if (!fullName || !email || !password) {
        return res.status(400).json({ code: 'VALIDATION_ERROR', error: 'Full name, email, and password are required.' });
      }

      const cleanEmail = email.trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(cleanEmail)) {
        return res.status(400).json({ code: 'VALIDATION_ERROR', error: 'Please enter a valid email address.' });
      }

      if (password.length < 6) {
        return res.status(400).json({ code: 'VALIDATION_ERROR', error: 'Password must be at least 6 characters long.' });
      }

      const result = await authService.registerMember({
        fullName,
        email,
        password,
        phoneNumber,
        address,
        city,
        state,
        pincode,
        academicAffiliation,
        tenantId,
        subdomain
      });

      if (result.error) {
        return res.status(result.status || 400).json(result);
      }
      res.status(201).json(result);
    } catch (err) {
      if (err.status) {
        return res.status(err.status).json({ code: err.code, error: err.message });
      }
      console.error('Member registration error:', err);
      res.status(500).json({ code: 'INTERNAL_SERVER_ERROR', error: 'Failed to process member registration.' });
    }
  }

  async forgotPassword(req, res) {
    const { email, tenantId, subdomain } = req.body || {};
    if (!email || typeof email !== 'string') {
      return res.status(400).json({ error: 'Email is required' });
    }

    const resolvedTenantId = tenantId || req.headers['x-tenant-id'] || null;
    const resolvedSubdomain = subdomain || req.headers['x-subdomain'] || null;

    try {
      const result = await authService.forgotPassword(email, req.ip, resolvedTenantId, resolvedSubdomain);
      if (result.error) {
        return res.status(result.status || 400).json(result);
      }
      res.json(result);
    } catch (err) {
      console.error('Forgot password error:', err.message || err);
      res.status(err.status || 500).json({ error: err.message || 'Internal server error processing password reset request' });
    }
  }

  async resetPassword(req, res) {
    const { token, password } = req.body || {};
    if (!token || !password) {
      return res.status(400).json({ error: 'Token and new password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    try {
      const result = await authService.resetPassword(token, password, req.ip);
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.json(result);
    } catch (err) {
      console.error('Reset password error:', err);
      res.status(500).json({ error: 'Internal server error updating password' });
    }
  }

  async getMe(req, res) {
    try {
      const user = await authService.getMe(req.user.userId || req.user.id);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json(user);
    } catch (err) {
      console.error('Get me error:', err);
      res.status(500).json({ error: 'Internal server error while fetching user profile' });
    }
  }
}

module.exports = new AuthController();
