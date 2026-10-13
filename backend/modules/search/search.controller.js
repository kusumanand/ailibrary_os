const searchService = require('./search.service');

/**
 * Search Controller
 * Single Responsibility: HTTP extraction and responses for catalog search endpoints.
 */
class SearchController {
  async search(req, res) {
    try {
      const branchId = req.branchId || req.query.branchId || null;
      const data = await searchService.advancedSearch(req.tenantId, req.user, { ...req.query, branchId });
      res.json(data);
    } catch (err) {
      console.error('Advanced search query error:', err);
      res.status(500).json({ error: 'Internal server error processing advanced search' });
    }
  }

  async autocomplete(req, res) {
    try {
      const suggestions = await searchService.getAutocomplete(req.tenantId, req.query.q);
      res.json({ suggestions });
    } catch (err) {
      console.error('Autocomplete error:', err);
      res.status(500).json({ error: 'Failed to generate search suggestions' });
    }
  }

  async getHistory(req, res) {
    try {
      const userId = req.user.userId || req.user.id;
      const history = await searchService.getHistory(req.tenantId, userId);
      res.json({ history });
    } catch (err) {
      console.error('Search history fetch error:', err);
      res.status(500).json({ error: 'Failed to fetch search history' });
    }
  }

  async saveSearch(req, res) {
    try {
      const userId = req.user.userId || req.user.id;
      const result = await searchService.saveSearch(req.tenantId, userId, req.body.name, req.body.query);
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.status(201).json(result.data);
    } catch (err) {
      console.error('Save search error:', err);
      res.status(500).json({ error: 'Failed to save search' });
    }
  }

  async getSavedSearches(req, res) {
    try {
      const userId = req.user.userId || req.user.id;
      const saved = await searchService.getSavedSearches(req.tenantId, userId);
      res.json({ saved });
    } catch (err) {
      console.error('Fetch saved searches error:', err);
      res.status(500).json({ error: 'Failed to fetch saved searches' });
    }
  }

  async getRelated(req, res) {
    try {
      const result = await searchService.getRelatedBooks(req.tenantId, req.params.id);
      if (result.error) {
        return res.status(result.status || 404).json({ error: result.error });
      }
      res.json(result);
    } catch (err) {
      console.error('Related resources search error:', err);
      res.status(500).json({ error: 'Failed to fetch related resources' });
    }
  }
}

module.exports = new SearchController();
