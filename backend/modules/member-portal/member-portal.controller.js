const memberPortalService = require('./member-portal.service');

/**
 * Member Portal Controller
 * Single Responsibility: HTTP request extraction and response formatting for the member portal endpoints.
 */
class MemberPortalController {
  async getDashboard(req, res) {
    try {
      const result = await memberPortalService.getDashboard(req.user.userId, req.tenantId);
      if (result.error) {
        return res.status(result.status || 404).json({ error: result.error });
      }
      res.json(result.data);
    } catch (err) {
      console.error('Member dashboard error:', err);
      res.status(500).json({ error: 'Internal server error fetching member dashboard' });
    }
  }

  async getLoans(req, res) {
    try {
      const loans = await memberPortalService.getLoans(req.user.userId, req.tenantId);
      res.json(loans);
    } catch (err) {
      console.error('List member loans error:', err);
      res.status(500).json({ error: 'Internal server error fetching loans' });
    }
  }

  async renewLoan(req, res) {
    try {
      const result = await memberPortalService.renewLoan(req.params.id, req.user.userId, req.tenantId, req.ip);
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.json(result);
    } catch (err) {
      console.error('Member renew error:', err);
      res.status(500).json({ error: 'Internal server error processing book renewal' });
    }
  }

  async getWishlist(req, res) {
    try {
      const wishlist = await memberPortalService.getWishlist(req.user.userId, req.tenantId);
      res.json(wishlist);
    } catch (err) {
      console.error('Get wishlist error:', err);
      res.status(500).json({ error: 'Internal server error fetching wishlist' });
    }
  }

  async addToWishlist(req, res) {
    try {
      const result = await memberPortalService.addToWishlist(req.user.userId, req.tenantId, req.params.bookId);
      res.status(result.status || 200).json(result);
    } catch (err) {
      console.error('Add wishlist error:', err);
      res.status(500).json({ error: 'Internal server error adding book to wishlist' });
    }
  }

  async removeFromWishlist(req, res) {
    try {
      const result = await memberPortalService.removeFromWishlist(req.user.userId, req.tenantId, req.params.bookId);
      res.json(result);
    } catch (err) {
      console.error('Delete wishlist error:', err);
      res.status(500).json({ error: 'Internal server error removing wishlist item' });
    }
  }

  async getFines(req, res) {
    try {
      const fines = await memberPortalService.getFines(req.user.userId, req.tenantId);
      res.json(fines);
    } catch (err) {
      console.error('Get member fines error:', err);
      res.status(500).json({ error: 'Internal server error fetching fines' });
    }
  }

  async payFine(req, res) {
    const { paymentMethod, amount } = req.body;
    try {
      const result = await memberPortalService.payFine(req.params.circulationId, req.user.userId, req.tenantId, { paymentMethod, amount }, req.ip);
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.json(result);
    } catch (err) {
      console.error('Pay fine error:', err);
      res.status(500).json({ error: 'Internal server error processing fine payment' });
    }
  }

  async getReadingHistory(req, res) {
    try {
      const history = await memberPortalService.getReadingHistory(req.user.userId, req.tenantId, req.query.page, req.query.limit);
      res.json(history);
    } catch (err) {
      console.error('Reading history error:', err);
      res.status(500).json({ error: 'Internal server error fetching reading history' });
    }
  }

  async getSupportTickets(req, res) {
    try {
      const tickets = await memberPortalService.getSupportTickets(req.user.userId, req.tenantId);
      res.json(tickets);
    } catch (err) {
      console.error('Get support tickets error:', err);
      res.status(500).json({ error: 'Internal server error fetching support tickets' });
    }
  }

  async createSupportTicket(req, res) {
    const { category, subject, description, priority } = req.body;
    if (!subject || !description) {
      return res.status(400).json({ error: 'Subject and Description are required' });
    }

    try {
      const ticket = await memberPortalService.createSupportTicket(req.tenantId, req.user.userId, {
        category,
        subject,
        description,
        priority
      });
      res.status(201).json(ticket);
    } catch (err) {
      console.error('Create support ticket error:', err);
      res.status(500).json({ error: 'Internal server error creating ticket' });
    }
  }

  async getTicketDetail(req, res) {
    try {
      const detail = await memberPortalService.getTicketDetail(req.params.id, req.user.userId, req.tenantId);
      if (detail.error) {
        return res.status(detail.status || 404).json({ error: detail.error });
      }
      res.json(detail);
    } catch (err) {
      console.error('Get ticket detail error:', err);
      res.status(500).json({ error: 'Internal server error fetching ticket details' });
    }
  }

  async replyToTicket(req, res) {
    const { message } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message cannot be empty' });
    }

    try {
      const reply = await memberPortalService.replyToTicket(req.params.id, req.user.userId, req.tenantId, message);
      if (reply.error) {
        return res.status(reply.status || 404).json({ error: reply.error });
      }
      res.status(201).json(reply);
    } catch (err) {
      console.error('Reply ticket error:', err);
      res.status(500).json({ error: 'Internal server error replying to ticket' });
    }
  }

  async changePassword(req, res) {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    }

    try {
      const result = await memberPortalService.changePassword(req.user.userId, req.tenantId, { currentPassword, newPassword }, req.ip);
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.json(result);
    } catch (err) {
      console.error('Change password error:', err);
      res.status(500).json({ error: 'Internal server error changing password' });
    }
  }

  async getReviews(req, res) {
    try {
      const data = await memberPortalService.getBookReviews(req.params.bookId, req.tenantId);
      res.json(data);
    } catch (err) {
      console.error('Get reviews error:', err);
      res.status(500).json({ error: 'Internal server error fetching book reviews' });
    }
  }

  async submitReview(req, res) {
    const { rating, reviewTitle, reviewText } = req.body;
    const numRating = parseInt(rating, 10);
    if (!numRating || numRating < 1 || numRating > 5) {
      return res.status(400).json({ error: 'Rating must be an integer between 1 and 5 stars.' });
    }

    try {
      const review = await memberPortalService.submitBookReview(req.params.bookId, req.user.userId, req.tenantId, {
        rating: numRating,
        reviewTitle,
        reviewText
      });
      res.status(201).json({ message: 'Review recorded!', review });
    } catch (err) {
      console.error('Submit review error:', err);
      res.status(500).json({ error: 'Internal server error submitting review' });
    }
  }

  async getRecommendations(req, res) {
    try {
      const data = await memberPortalService.getRecommendations(req.user.userId, req.tenantId);
      res.json(data);
    } catch (err) {
      console.error('Get recommendations error:', err);
      res.status(500).json({ error: 'Internal server error fetching recommendations' });
    }
  }

  async getPreferences(req, res) {
    try {
      const prefs = await memberPortalService.getPreferences(req.user.userId, req.tenantId);
      res.json(prefs);
    } catch (err) {
      console.error('Get preferences error:', err);
      res.status(500).json({ error: 'Internal server error fetching notification preferences' });
    }
  }

  async updatePreferences(req, res) {
    try {
      const updated = await memberPortalService.updatePreferences(req.user.userId, req.tenantId, req.body, req.ip);
      res.json({ message: 'Notification preferences updated successfully', preferences: updated });
    } catch (err) {
      console.error('Update preferences error:', err);
      res.status(500).json({ error: 'Internal server error updating notification preferences' });
    }
  }
}

module.exports = new MemberPortalController();

