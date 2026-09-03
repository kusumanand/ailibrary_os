const aiEngineService = require('./ai-engine.service');

/**
 * AI Engine Controller
 * Single Responsibility: HTTP extraction and response formatting for AI intelligence endpoints.
 */
class AiEngineController {
  async getSummary(req, res) {
    try {
      const summary = await aiEngineService.getSummary(req.tenantId);
      res.json(summary);
    } catch (err) {
      console.error('AI engine summary error:', err);
      res.status(500).json({ error: 'Internal server error while computing AI engine summary' });
    }
  }

  async getRecommendations(req, res) {
    try {
      const recs = await aiEngineService.getRecommendations(req.tenantId);
      res.json(recs);
    } catch (err) {
      console.error('AI recommendations error:', err);
      res.status(500).json({ error: 'Internal server error while computing AI recommendations' });
    }
  }

  async chat(req, res) {
    const { prompt } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: 'Prompt query is required' });
    }

    try {
      const result = await aiEngineService.chat(req.tenantId, prompt);
      res.json(result);
    } catch (err) {
      console.error('AI assistant chat error:', err);
      res.status(500).json({ error: 'Internal server error processing AI assistant query' });
    }
  }

  async generateQuiz(req, res) {
    const { topic, bookId } = req.body;
    try {
      const quiz = await aiEngineService.generateQuiz(req.tenantId, topic, bookId);
      res.json(quiz);
    } catch (err) {
      console.error('AI assistant quiz error:', err);
      res.status(500).json({ error: 'Failed to generate study flashcards quiz' });
    }
  }

  async generateCitation(req, res) {
    const { bookId, customData } = req.body;
    try {
      const citations = await aiEngineService.generateCitation(req.tenantId, bookId, customData);
      res.json(citations);
    } catch (err) {
      console.error('Citation generation error:', err);
      res.status(500).json({ error: 'Failed to generate bibliographic citations' });
    }
  }
}

module.exports = new AiEngineController();
