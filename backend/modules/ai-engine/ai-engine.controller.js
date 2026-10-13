const aiEngineService = require('./ai-engine.service');
const { logAction } = require('../../utils/audit');

/**
 * AI Engine Controller
 * Single Responsibility: HTTP extraction and response formatting for AI intelligence endpoints.
 */
class AiEngineController {
  async getSummary(req, res) {
    try {
      const branchId = req.branchId || req.query.branchId || null;
      const summary = await aiEngineService.getSummary(req.tenantId, branchId);
      await logAction({
        tenantId: req.tenantId,
        userId: req.user?.userId,
        action: 'AI_INVENTORY_ANALYSIS',
        module: 'ai_engine',
        resourceType: 'analytics',
        details: {},
        ipAddress: req.ip
      });
      res.json(summary);
    } catch (err) {
      console.error('AI engine summary error:', err);
      res.status(500).json({ error: 'Internal server error while computing AI engine summary' });
    }
  }

  async getRecommendations(req, res) {
    try {
      const branchId = req.branchId || req.query.branchId || null;
      const recs = await aiEngineService.getRecommendations(req.tenantId, branchId);
      await logAction({
        tenantId: req.tenantId,
        userId: req.user?.userId,
        action: 'AI_RECOMMENDATIONS_FETCH',
        module: 'ai_engine',
        resourceType: 'recommendations',
        details: {},
        ipAddress: req.ip
      });
      res.json(recs);
    } catch (err) {
      console.error('AI recommendations error:', err);
      res.status(500).json({ error: 'Internal server error while computing AI recommendations' });
    }
  }

  async chat(req, res) {
    const { prompt, branchId: bodyBranchId } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: 'Prompt query is required' });
    }

    try {
      const branchId = bodyBranchId || req.branchId || req.query.branchId || null;
      const result = await aiEngineService.chat(req.tenantId, prompt, branchId);
      await logAction({
        tenantId: req.tenantId,
        userId: req.user?.userId,
        action: 'AI_ASSISTANT_CHAT',
        module: 'ai_engine',
        resourceType: 'ai_queries',
        details: { prompt: String(prompt).slice(0, 80), aiMode: result.aiMode },
        ipAddress: req.ip
      });
      res.json(result);
    } catch (err) {
      console.error('AI assistant chat error:', err);
      res.status(500).json({ error: 'Internal server error processing AI assistant query' });
    }
  }

  async generateCitation(req, res) {
    const { bookId, customData } = req.body;
    try {
      const citations = await aiEngineService.generateCitation(req.tenantId, bookId, customData);
      await logAction({
        tenantId: req.tenantId,
        userId: req.user?.userId,
        action: 'AI_CITATION_GENERATED',
        module: 'ai_engine',
        resourceType: 'citations',
        details: { bookId: bookId || null },
        ipAddress: req.ip
      });
      res.json(citations);
    } catch (err) {
      console.error('Citation generation error:', err);
      res.status(500).json({ error: 'Failed to generate bibliographic citations' });
    }
  }
}

module.exports = new AiEngineController();
