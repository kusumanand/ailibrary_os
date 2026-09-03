const express = require('express');
const { authenticate, requireTenant, requirePermission, requireFeature } = require('../../middleware/rbac');
const aiEngineController = require('./ai-engine.controller');

/**
 * AI Engine Router
 * Single Responsibility: Defines AI Assistant, Citations, Flashcards, and Inventory Insights routes.
 */
const router = express.Router();
router.use(authenticate, requireTenant);

router.get('/summary', requirePermission('AI_INSIGHTS_VIEW'), requireFeature('AI_ENGINE'), (req, res) => aiEngineController.getSummary(req, res));
router.get('/recommendations', requirePermission('AI_RECOMMENDATIONS'), requireFeature('AI_RECOMMENDATIONS'), (req, res) => aiEngineController.getRecommendations(req, res));

router.post('/assistant/chat', (req, res) => aiEngineController.chat(req, res));
router.post('/assistant/quiz', (req, res) => aiEngineController.generateQuiz(req, res));
router.post('/citation/generate', requirePermission('CITATION_GENERATE'), (req, res) => aiEngineController.generateCitation(req, res));

module.exports = router;
