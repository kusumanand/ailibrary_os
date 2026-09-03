const digitalService = require('./digital.service');

/**
 * Digital Controller
 * Single Responsibility: HTTP request handling and JSON responses for digital library.
 */
class DigitalController {
  async getDashboard(req, res) {
    try {
      const data = await digitalService.getDashboard(req.tenantId);
      res.json(data);
    } catch (err) {
      console.error('Digital dashboard error:', err);
      res.status(500).json({ error: 'Internal server error fetching digital dashboard stats' });
    }
  }

  async listLicenses(req, res) {
    try {
      const data = await digitalService.listLicenses(req.tenantId);
      res.json(data);
    } catch (err) {
      console.error('List digital licenses error:', err);
      res.status(500).json({ error: 'Internal server error listing digital licenses' });
    }
  }

  async createLicense(req, res) {
    const { digitalBookId, totalSeats, expiresAt } = req.body;
    if (!digitalBookId || !totalSeats) {
      return res.status(400).json({ error: 'digitalBookId and totalSeats are required' });
    }

    try {
      const license = await digitalService.createLicense(req.tenantId, req.user.userId, { digitalBookId, totalSeats, expiresAt }, req.ip);
      res.status(201).json(license);
    } catch (err) {
      console.error('Create digital license error:', err);
      res.status(500).json({ error: 'Internal server error creating digital license' });
    }
  }

  async listBooks(req, res) {
    const search = (req.query.search || req.query.q || '').trim();
    try {
      const books = await digitalService.listBooks(req.tenantId, search);
      res.json(books);
    } catch (err) {
      console.error('List digital books error:', err);
      res.status(500).json({ error: 'Internal server error listing digital books' });
    }
  }

  async createBook(req, res) {
    const { title, author, isbn, category, description, fileUrl, fileFormat, maxSeats, leaseHours, allowDownload, allowPrint, allowCopy } = req.body;
    if (!title || !author) {
      return res.status(400).json({ error: 'Title and author are required' });
    }

    try {
      const digitalBook = await digitalService.createBook(req.tenantId, req.user.userId, {
        title,
        author,
        isbn,
        category,
        description,
        fileUrl,
        fileFormat,
        maxSeats,
        leaseHours,
        allowDownload,
        allowPrint,
        allowCopy
      }, req.ip);
      res.status(201).json(digitalBook);
    } catch (err) {
      console.error('Create digital book error:', err);
      res.status(500).json({ error: 'Internal server error creating digital book' });
    }
  }

  async createSession(req, res) {
    const { digitalBookId } = req.body;
    if (!digitalBookId) {
      return res.status(400).json({ error: 'digitalBookId is required' });
    }

    try {
      const result = await digitalService.createSession(req.tenantId, req.user.userId, digitalBookId, req.ip);
      if (result.error) {
        return res.status(result.status || 400).json({ error: result.error });
      }
      res.status(result.status || 200).json(result);
    } catch (err) {
      console.error('Create reader session error:', err);
      res.status(500).json({ error: 'Internal server error starting DRM reading session' });
    }
  }

  async heartbeatSession(req, res) {
    const { currentPage, readingPercent } = req.body;
    try {
      const session = await digitalService.updateHeartbeat(req.params.id, req.tenantId, req.user.userId, currentPage, readingPercent);
      if (session.error) {
        return res.status(session.status || 404).json({ error: session.error });
      }
      res.json(session);
    } catch (err) {
      console.error('Session heartbeat error:', err);
      res.status(500).json({ error: 'Internal server error updating session heartbeat' });
    }
  }

  async endSession(req, res) {
    try {
      const result = await digitalService.endSession(req.params.id, req.tenantId, req.user.userId);
      res.json(result);
    } catch (err) {
      console.error('End session error:', err);
      res.status(500).json({ error: 'Internal server error ending DRM reading session' });
    }
  }

  async getSessionContent(req, res) {
    try {
      const result = await digitalService.getSessionContent(req.params.id, req.tenantId, req.user.userId);
      if (result.error) {
        return res.status(result.status || 403).json({ error: result.error });
      }
      res.json(result);
    } catch (err) {
      console.error('Get DRM content error:', err);
      res.status(500).json({ error: 'Internal server error retrieving DRM content stream' });
    }
  }

  async exportCsv(req, res) {
    try {
      const csv = await digitalService.generateExportCsv(req.tenantId);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="digital_catalog.csv"');
      res.send(csv);
    } catch (err) {
      console.error('Export digital error:', err);
      res.status(500).json({ error: 'Internal server error exporting digital catalog' });
    }
  }
}

module.exports = new DigitalController();
