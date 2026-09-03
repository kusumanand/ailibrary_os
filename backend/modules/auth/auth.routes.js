const express = require('express');
const rateLimit = require('express-rate-limit');
const authController = require('./auth.controller');

/**
 * Auth Router
 * Single Responsibility: Defines auth HTTP endpoints and rate-limit middleware mappings.
 */
const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 100 : 5000,
  message: { error: 'Too many login attempts. Please try again in a few minutes.' },
  standardHeaders: true,
  legacyHeaders: false
});

router.post('/login', loginLimiter, (req, res) => authController.login(req, res));
router.get('/subscription/tiers', (req, res) => authController.getSubscriptionTiers(req, res));
router.post('/register', (req, res) => authController.registerTenant(req, res));
router.post('/refresh', (req, res) => authController.refresh(req, res));
router.post('/logout', (req, res) => authController.logout(req, res));
router.post(['/register-member', '/member-register'], (req, res) => authController.registerMember(req, res));
router.post('/forgot-password', (req, res) => authController.forgotPassword(req, res));
router.post('/reset-password', (req, res) => authController.resetPassword(req, res));

module.exports = router;
