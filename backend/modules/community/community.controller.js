const communityService = require('./community.service');

/**
 * Community Controller
 * Single Responsibility: HTTP extraction and response formatting for community reviews and inquiries.
 */
class CommunityController {
  async getReviews(req, res) {
    try {
      const data = await communityService.getBookReviews(req.tenantId, req.params.bookId);
      res.json(data);
    } catch (err) {
      console.error('Fetch reviews error:', err);
      res.status(500).json({ error: 'Failed to fetch resource reviews' });
    }
  }

  async createReview(req, res) {
    try {
      const userId = req.user.userId || req.user.id;
      const result = await communityService.createBookReview(req.tenantId, userId, req.body);
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.status(201).json(result.data);
    } catch (err) {
      console.error('Submit review error:', err);
      res.status(500).json({ error: 'Failed to submit resource review' });
    }
  }

  async getInquiries(req, res) {
    try {
      const inquiries = await communityService.getInquiries(req.tenantId, req.user);
      res.json({ inquiries });
    } catch (err) {
      console.error('Fetch librarian inquiries error:', err);
      res.status(500).json({ error: 'Failed to fetch librarian inquiries' });
    }
  }

  async createInquiry(req, res) {
    try {
      const userId = req.user.userId || req.user.id;
      const result = await communityService.createInquiry(req.tenantId, userId, req.body);
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.status(201).json(result.data);
    } catch (err) {
      console.error('Create librarian inquiry error:', err);
      res.status(500).json({ error: 'Failed to create inquiry ticket' });
    }
  }

  async respondInquiry(req, res) {
    try {
      const staffUserId = req.user.userId || req.user.id;
      const result = await communityService.respondToInquiry(req.tenantId, staffUserId, req.params.id, req.body);
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.json(result.data);
    } catch (err) {
      console.error('Respond to inquiry error:', err);
      res.status(500).json({ error: 'Failed to respond to inquiry ticket' });
    }
  }
}

module.exports = new CommunityController();
