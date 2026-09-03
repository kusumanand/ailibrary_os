const publicService = require('./public.service');
const { resolveTenant } = require('./public.helpers');

/**
 * Public Controller
 * Single Responsibility: HTTP extraction and responses for public guest endpoints.
 */
class PublicController {
  async getInfo(req, res) {
    try {
      const tenant = await resolveTenant(req);
      if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

      const data = await publicService.getLibraryInfo(tenant);
      res.json(data);
    } catch (err) {
      console.error('Public info error:', err);
      res.status(500).json({ error: 'Internal server error fetching public library info' });
    }
  }

  async getDashboard(req, res) {
    try {
      const tenant = await resolveTenant(req);
      if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

      const data = await publicService.getDashboard(tenant);
      res.json(data);
    } catch (err) {
      console.error('Public dashboard error:', err);
      res.status(500).json({ error: 'Internal server error loading guest dashboard' });
    }
  }

  async getBooks(req, res) {
    try {
      const tenant = await resolveTenant(req);
      if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

      const data = await publicService.searchBooks(tenant, req.query);
      res.json(data);
    } catch (err) {
      console.error('Public book search error:', err);
      res.status(500).json({ error: 'Internal server error searching public catalog' });
    }
  }

  async getPopularBooks(req, res) {
    try {
      const tenant = await resolveTenant(req);
      if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

      const books = await publicService.getPopularBooks(tenant);
      res.json(books);
    } catch (err) {
      console.error('Popular books error:', err);
      res.status(500).json({ error: 'Failed to fetch popular books' });
    }
  }

  async getNewArrivals(req, res) {
    try {
      const tenant = await resolveTenant(req);
      if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

      const books = await publicService.getNewArrivals(tenant);
      res.json(books);
    } catch (err) {
      console.error('New arrivals error:', err);
      res.status(500).json({ error: 'Failed to fetch new arrivals' });
    }
  }

  async getBookById(req, res) {
    try {
      const tenant = await resolveTenant(req);
      if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

      const book = await publicService.getBookDetails(tenant, req.params.id);
      if (!book) {
        return res.status(404).json({ error: 'Book not found' });
      }
      res.json(book);
    } catch (err) {
      console.error('Public book detail error:', err);
      res.status(500).json({ error: 'Failed to load book details' });
    }
  }

  async getCategories(req, res) {
    try {
      const tenant = await resolveTenant(req);
      if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

      const categories = await publicService.getCategories(tenant);
      res.json(categories);
    } catch (err) {
      console.error('Public category error:', err);
      res.status(500).json({ error: 'Internal server error fetching categories' });
    }
  }

  async getEvents(req, res) {
    try {
      const tenant = await resolveTenant(req);
      if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

      const events = await publicService.getEvents(tenant);
      res.json(events);
    } catch (err) {
      console.error('Public events error:', err);
      res.status(500).json({ error: 'Failed to fetch public events' });
    }
  }

  async getAnnouncements(req, res) {
    try {
      const tenant = await resolveTenant(req);
      if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

      const announcements = await publicService.getAnnouncements(tenant);
      res.json(announcements);
    } catch (err) {
      console.error('Public announcements error:', err);
      res.status(500).json({ error: 'Failed to fetch announcements' });
    }
  }

  async getBranches(req, res) {
    try {
      const tenant = await resolveTenant(req);
      if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

      const branches = await publicService.getBranches(tenant);
      res.json(branches);
    } catch (err) {
      console.error('Public branches error:', err);
      res.status(500).json({ error: 'Failed to fetch public branch directory' });
    }
  }

  async getMembershipPlans(req, res) {
    try {
      const tenant = await resolveTenant(req);
      if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

      const plans = await publicService.getMembershipPlans(tenant);
      res.json(plans);
    } catch (err) {
      console.error('Public membership plans error:', err);
      res.status(500).json({ error: 'Failed to fetch membership plans' });
    }
  }

  async getFaqs(req, res) {
    try {
      const tenant = await resolveTenant(req);
      if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

      const faqs = await publicService.getFaqs(tenant);
      res.json(faqs);
    } catch (err) {
      console.error('Public FAQ error:', err);
      res.status(500).json({ error: 'Failed to fetch FAQs' });
    }
  }

  async submitContact(req, res) {
    try {
      const tenant = await resolveTenant(req);
      if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

      const { name, email, phone, subject, message } = req.body || {};
      if (!name || !email || !subject || !message) {
        return res.status(400).json({ error: 'Name, email, subject, and message are required fields' });
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ error: 'Please enter a valid email address' });
      }

      const inquiry = await publicService.submitContactInquiry(tenant, { name, email, phone, subject, message });

      res.status(201).json({
        message: 'Thank you! Your message has been received. Our library staff will respond shortly.',
        inquiryId: inquiry.id
      });
    } catch (err) {
      console.error('Public inquiry submit error:', err);
      res.status(500).json({ error: 'Failed to submit inquiry' });
    }
  }

  async askAiAssistant(req, res) {
    try {
      const tenant = await resolveTenant(req);
      if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

      const { prompt } = req.body || {};
      if (!prompt || typeof prompt !== 'string') {
        return res.status(400).json({ error: 'Prompt string is required' });
      }

      const result = await publicService.askAiAssistant(tenant, prompt);
      res.json(result);
    } catch (err) {
      console.error('Public AI Assistant error:', err);
      res.status(500).json({ error: 'AI Assistant temporarily unavailable' });
    }
  }

  async searchAi(req, res) {
    try {
      const tenant = await resolveTenant(req);
      if (!tenant) return res.status(404).json({ error: 'Library tenant not found' });

      const { query: queryText } = req.body || {};
      if (!queryText) {
        return res.status(400).json({ error: 'Query text is required' });
      }

      const result = await publicService.searchAiCatalog(tenant, queryText);
      res.json(result);
    } catch (err) {
      console.error('Public AI Search error:', err);
      res.status(500).json({ error: 'AI Search failed' });
    }
  }
}

module.exports = new PublicController();
