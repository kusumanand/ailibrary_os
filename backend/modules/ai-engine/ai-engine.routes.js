const express = require('express');
const rateLimit = require('express-rate-limit');
const { authenticate, requireTenant, requirePermission, requireFeature } = require('../../middleware/rbac');
const aiEngineController = require('./ai-engine.controller');

/**
 * AI Engine Router
 * Single Responsibility: Defines AI Assistant, Citations, Flashcards, and Inventory Insights routes.
 */
const router = express.Router();
router.use(authenticate, requireTenant);

/**
 * Cost guard: every chat/quiz call now hits a paid external AI API.
 * Limit per user (falls back to tenant) so one account cannot burn the whole API budget.
 * Tune with AI_RATE_LIMIT_PER_MIN (default 15 requests / minute / user).
 */
const aiCallLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: parseInt(process.env.AI_RATE_LIMIT_PER_MIN, 10) || 15,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `ai:${req.tenantId || 'na'}:${req.user?.id || req.user?.userId || 'anon'}`,
  message: { error: 'Too many AI requests. Please wait a minute and try again.' }
});

router.get('/summary', requirePermission('AI_INSIGHTS_VIEW'), requireFeature('AI_ENGINE'), (req, res) => aiEngineController.getSummary(req, res));
router.get('/recommendations', requirePermission('AI_RECOMMENDATIONS'), requireFeature('AI_RECOMMENDATIONS'), (req, res) => aiEngineController.getRecommendations(req, res));

// Chat is protected by tenant authentication and a per-user cost guard. It can
// return the safe catalog-backed fallback when an AI provider is unavailable.
router.post('/assistant/chat', aiCallLimiter, (req, res) => aiEngineController.chat(req, res));
router.post('/citation/generate', requirePermission('CITATION_GENERATE'), (req, res) => aiEngineController.generateCitation(req, res));

module.exports = router;
