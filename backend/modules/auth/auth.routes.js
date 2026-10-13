const express = require('express');
const rateLimit = require('express-rate-limit');
const authController = require('./auth.controller');
const { authenticateToken } = require('../../middleware/auth');

/**
 * Auth Router
 * Single Responsibility: Defines auth HTTP endpoints and rate-limit middleware mappings.
 */
const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.RATE_LIMIT_MAX_LOGIN ? parseInt(process.env.RATE_LIMIT_MAX_LOGIN, 10) : (process.env.NODE_ENV === 'production' && process.env.ENABLE_DEMO_ACCOUNTS !== 'true' ? 100 : 5000),
  message: { error: 'Too many login attempts. Please try again in a few minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => process.env.NODE_ENV === 'test'
});

const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.RATE_LIMIT_MAX_REGISTER ? parseInt(process.env.RATE_LIMIT_MAX_REGISTER, 10) : (process.env.NODE_ENV === 'production' && process.env.ENABLE_DEMO_ACCOUNTS !== 'true' ? 30 : 1000),
  message: { error: 'Too many registration attempts. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => process.env.NODE_ENV === 'test'
});

const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.RATE_LIMIT_MAX_RESET ? parseInt(process.env.RATE_LIMIT_MAX_RESET, 10) : (process.env.NODE_ENV === 'production' && process.env.ENABLE_DEMO_ACCOUNTS !== 'true' ? 10 : 500),
  message: { error: 'Too many password reset requests. Please try again in a few minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => process.env.NODE_ENV === 'test'
});

router.post('/login', loginLimiter, (req, res) => authController.login(req, res));
router.get('/me', authenticateToken, (req, res) => authController.getMe(req, res));
router.get('/subscription/tiers', (req, res) => authController.getSubscriptionTiers(req, res));
router.post('/register', registerLimiter, (req, res) => authController.registerTenant(req, res));
router.post(['/refresh', '/refresh-token'], (req, res) => authController.refresh(req, res));
router.post('/logout', (req, res) => authController.logout(req, res));
router.post(['/register-member', '/member-register'], registerLimiter, (req, res) => authController.registerMember(req, res));
router.post('/forgot-password', passwordResetLimiter, (req, res) => authController.forgotPassword(req, res));
router.post('/reset-password', passwordResetLimiter, (req, res) => authController.resetPassword(req, res));

module.exports = router;
