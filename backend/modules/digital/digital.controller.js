const digitalService = require('./digital.service');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUUID(str) {
  return typeof str === 'string' && UUID_REGEX.test(str);
}

/**
 * Digital Controller
 * Single Responsibility: HTTP request validation, input sanitization, and JSON responses for digital library.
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
    if (!digitalBookId || !isValidUUID(digitalBookId)) {
      return res.status(400).json({ error: 'Valid digitalBookId UUID is required' });
    }
    const seats = parseInt(totalSeats, 10);
    if (isNaN(seats) || seats < 1 || seats > 1000) {
      return res.status(400).json({ error: 'totalSeats must be an integer between 1 and 1000' });
    }

    try {
      const license = await digitalService.createLicense(req.tenantId, req.user.userId, { digitalBookId, totalSeats: seats, expiresAt }, req.ip);
      res.status(201).json(license);
    } catch (err) {
      console.error('Create digital license error:', err);
      res.status(500).json({ error: 'Internal server error creating digital license' });
    }
  }

  async listBooks(req, res) {
    const search = (req.query.search || req.query.q || '').trim().slice(0, 150);
    try {
      const books = await digitalService.listBooks(req.tenantId, search);
      res.json(books);
    } catch (err) {
      console.error('List digital books error:', err);
      res.status(500).json({ error: 'Internal server error listing digital books' });
    }
  }

  async createBook(req, res) {
    const {
      title,
      author,
      isbn,
      category,
      description,
      fileUrl,
      storageKey,
      fileFormat,
      maxSeats,
      leaseHours,
      allowDownload,
      allowPrint,
      allowCopy,
      maxDevicesPerUser
    } = req.body;

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ error: 'Valid title is required' });
    }
    if (!author || typeof author !== 'string' || !author.trim()) {
      return res.status(400).json({ error: 'Valid author is required' });
    }

    const cleanFileUrl = typeof fileUrl === 'string' ? fileUrl.trim() : '';
    const cleanStorageKey = typeof storageKey === 'string' ? storageKey.trim() : '';
    const effectiveAsset = cleanFileUrl || cleanStorageKey;

    if (!effectiveAsset) {
      return res.status(400).json({
        error: 'Digital Asset is required: Please provide either a File URL or a Storage Key'
      });
    }

    if (maxSeats === undefined || maxSeats === null || maxSeats === '') {
      return res.status(400).json({
        error: 'DRM Settings error: maxSeats (concurrent reader seats) is required'
      });
    }
    const seats = parseInt(maxSeats, 10);
    if (isNaN(seats) || seats < 1 || seats > 1000) {
      return res.status(400).json({
        error: 'DRM Settings error: maxSeats must be an integer between 1 and 1000'
      });
    }

    if (leaseHours === undefined || leaseHours === null || leaseHours === '') {
      return res.status(400).json({
        error: 'DRM Settings error: leaseHours is required'
      });
    }
    const hours = parseInt(leaseHours, 10);
    if (isNaN(hours) || hours < 1 || hours > 720) {
      return res.status(400).json({
        error: 'DRM Settings error: leaseHours must be an integer between 1 and 720'
      });
    }

    const devices = maxDevicesPerUser ? parseInt(maxDevicesPerUser, 10) : 3;

    try {
      const digitalBook = await digitalService.createBook(req.tenantId, req.user.userId, {
        title: title.trim().slice(0, 255),
        author: author.trim().slice(0, 255),
        isbn: isbn ? String(isbn).trim().slice(0, 50) : null,
        category: category ? String(category).trim().slice(0, 100) : 'General',
        description: description ? String(description).trim().slice(0, 2000) : null,
        fileUrl: effectiveAsset,
        storageKey: cleanStorageKey || null,
        fileFormat: ['pdf', 'epub', 'mobi', 'docx', 'audio', 'video', 'research_paper', 'dataset', 'interactive'].includes(fileFormat) ? fileFormat : (fileFormat ? String(fileFormat).trim().slice(0, 20) : 'pdf'),
        maxSeats: seats,
        leaseHours: hours,
        allowDownload: Boolean(allowDownload),
        allowPrint: Boolean(allowPrint),
        allowCopy: Boolean(allowCopy),
        maxDevicesPerUser: Math.max(1, Math.min(10, devices))
      }, req.ip);
      res.status(201).json(digitalBook);
    } catch (err) {
      console.error('Create digital book error:', err);
      res.status(500).json({ error: 'Internal server error creating digital book' });
    }
  }

  async updateBook(req, res) {
    const bookId = req.params.id;
    if (!isValidUUID(bookId)) {
      return res.status(400).json({ error: 'Valid digital book UUID is required' });
    }

    try {
      const updated = await digitalService.updateBook(req.tenantId, req.user.userId, bookId, req.body, req.ip);
      if (!updated) {
        return res.status(404).json({ error: 'Digital publication not found' });
      }
      res.json(updated);
    } catch (err) {
      console.error('Update digital book error:', err);
      res.status(500).json({ error: 'Internal server error updating digital publication' });
    }
  }

  async deleteBook(req, res) {
    const bookId = req.params.id;
    if (!isValidUUID(bookId)) {
      return res.status(400).json({ error: 'Valid digital book UUID is required' });
    }

    try {
      const deleted = await digitalService.deleteBook(req.tenantId, req.user.userId, bookId, req.ip);
      if (!deleted) {
        return res.status(404).json({ error: 'Digital publication not found' });
      }
      res.json({ message: 'Digital publication deleted successfully', id: bookId });
    } catch (err) {
      console.error('Delete digital book error:', err);
      res.status(500).json({ error: 'Internal server error deleting digital publication' });
    }
  }

  async createSession(req, res) {
    const { digitalBookId, deviceId, deviceName } = req.body;
    if (!digitalBookId || !isValidUUID(digitalBookId)) {
      return res.status(400).json({ error: 'Valid digitalBookId UUID is required' });
    }

    const clientDeviceId = deviceId ? String(deviceId).trim().slice(0, 100) : (req.headers['user-agent'] ? `ua_${Buffer.from(req.headers['user-agent']).toString('base64').slice(0, 24)}` : 'browser_default');
    const clientDeviceName = deviceName ? String(deviceName).trim().slice(0, 150) : 'Web Reader';

    try {
      const result = await digitalService.createSession(req.tenantId, req.user.userId, digitalBookId, clientDeviceId, clientDeviceName, req.ip);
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
    if (!isValidUUID(req.params.id)) {
      return res.status(400).json({ error: 'Invalid sessionId UUID format' });
    }
    const currentPage = req.body.currentPage ? Math.max(1, Math.min(5000, parseInt(req.body.currentPage, 10))) : 1;
    const readingPercent = req.body.readingPercent ? Math.max(0, Math.min(100, parseInt(req.body.readingPercent, 10))) : 0;

    try {
      const session = await digitalService.updateHeartbeat(req.params.id, req.tenantId, req.user.userId, currentPage, readingPercent);
      if (session.error) {
        return res.status(session.status || 403).json({ error: session.error });
      }
      res.json(session);
    } catch (err) {
      console.error('Session heartbeat error:', err);
      res.status(500).json({ error: 'Internal server error updating session heartbeat' });
    }
  }

  async endSession(req, res) {
    if (!isValidUUID(req.params.id)) {
      return res.status(400).json({ error: 'Invalid sessionId UUID format' });
    }
    try {
      const result = await digitalService.endSession(req.params.id, req.tenantId, req.user.userId);
      res.json(result);
    } catch (err) {
      console.error('End session error:', err);
      res.status(500).json({ error: 'Internal server error ending DRM reading session' });
    }
  }

  async listActiveSessions(req, res) {
    try {
      const sessions = await digitalService.listActiveSessionsAdmin(req.tenantId);
      res.json(sessions);
    } catch (err) {
      console.error('List active sessions error:', err);
      res.status(500).json({ error: 'Internal server error listing active reading sessions' });
    }
  }

  async revokeSession(req, res) {
    if (!isValidUUID(req.params.id)) {
      return res.status(400).json({ error: 'Invalid sessionId UUID format' });
    }
    try {
      const result = await digitalService.revokeSession(req.tenantId, req.user.userId, req.params.id, req.ip);
      res.json(result);
    } catch (err) {
      console.error('Revoke session error:', err);
      res.status(500).json({ error: 'Internal server error revoking DRM reading session' });
    }
  }

  async getSessionContent(req, res) {
    if (!isValidUUID(req.params.id)) {
      return res.status(400).json({ error: 'Invalid sessionId UUID format' });
    }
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

  // --- Device Management ---
  async listUserDevices(req, res) {
    try {
      const devices = await digitalService.listUserDevices(req.tenantId, req.user.userId);
      res.json(devices);
    } catch (err) {
      console.error('List user devices error:', err);
      res.status(500).json({ error: 'Internal server error fetching registered devices' });
    }
  }

  async revokeUserDevice(req, res) {
    const { deviceId } = req.params;
    if (!deviceId || typeof deviceId !== 'string') {
      return res.status(400).json({ error: 'Valid deviceId is required' });
    }
    try {
      const result = await digitalService.revokeUserDevice(req.tenantId, req.user.userId, deviceId, req.ip);
      res.json(result);
    } catch (err) {
      console.error('Revoke user device error:', err);
      res.status(500).json({ error: 'Internal server error revoking device' });
    }
  }

  // --- Reading Progress & My Library ---
  async getMyLibrary(req, res) {
    try {
      const books = await digitalService.getMyLibrary(req.tenantId, req.user.userId);
      res.json(books);
    } catch (err) {
      console.error('Get my digital library error:', err);
      res.status(500).json({ error: 'Internal server error fetching my digital library' });
    }
  }

  async getBookProgress(req, res) {
    if (!isValidUUID(req.params.id)) {
      return res.status(400).json({ error: 'Invalid digitalBookId UUID format' });
    }
    try {
      const progress = await digitalService.getBookProgress(req.tenantId, req.user.userId, req.params.id);
      res.json(progress);
    } catch (err) {
      console.error('Get book progress error:', err);
      res.status(500).json({ error: 'Internal server error fetching reading progress' });
    }
  }

  async saveProgress(req, res) {
    if (!isValidUUID(req.params.id)) {
      return res.status(400).json({ error: 'Invalid digitalBookId UUID format' });
    }
    const lastPage = req.body.lastPage ? Math.max(1, Math.min(5000, parseInt(req.body.lastPage, 10))) : 1;
    const readingPercent = req.body.readingPercent ? Math.max(0, Math.min(100, parseInt(req.body.readingPercent, 10))) : 0;
    const durationSeconds = req.body.durationSeconds ? Math.max(0, Math.min(86400, parseInt(req.body.durationSeconds, 10))) : 0;

    try {
      const progress = await digitalService.saveProgress(req.tenantId, req.user.userId, req.params.id, lastPage, readingPercent, durationSeconds);
      res.json(progress);
    } catch (err) {
      console.error('Save progress error:', err);
      res.status(500).json({ error: 'Internal server error saving reading progress' });
    }
  }

  // --- Bookmarks ---
  async listBookmarks(req, res) {
    if (!isValidUUID(req.params.id)) {
      return res.status(400).json({ error: 'Invalid digitalBookId UUID format' });
    }
    try {
      const bookmarks = await digitalService.listBookmarks(req.tenantId, req.user.userId, req.params.id);
      res.json(bookmarks);
    } catch (err) {
      console.error('List bookmarks error:', err);
      res.status(500).json({ error: 'Internal server error listing bookmarks' });
    }
  }

  async createBookmark(req, res) {
    if (!isValidUUID(req.params.id)) {
      return res.status(400).json({ error: 'Invalid digitalBookId UUID format' });
    }
    const { pageNumber, title, note } = req.body;
    const page = parseInt(pageNumber, 10);
    if (isNaN(page) || page < 1 || page > 5000) {
      return res.status(400).json({ error: 'pageNumber must be an integer between 1 and 5000' });
    }
    try {
      const bookmark = await digitalService.createBookmark(req.tenantId, req.user.userId, req.params.id, {
        pageNumber: page,
        title: title ? String(title).trim().slice(0, 255) : `Page ${page}`,
        note: note ? String(note).trim().slice(0, 1000) : null
      }, req.ip);
      res.status(201).json(bookmark);
    } catch (err) {
      console.error('Create bookmark error:', err);
      res.status(500).json({ error: 'Internal server error creating bookmark' });
    }
  }

  async deleteBookmark(req, res) {
    if (!isValidUUID(req.params.bookmarkId)) {
      return res.status(400).json({ error: 'Invalid bookmarkId UUID format' });
    }
    try {
      const deleted = await digitalService.deleteBookmark(req.tenantId, req.user.userId, req.params.bookmarkId);
      res.json({ id: req.params.bookmarkId, deleted });
    } catch (err) {
      console.error('Delete bookmark error:', err);
      res.status(500).json({ error: 'Internal server error deleting bookmark' });
    }
  }

  // --- Notes ---
  async listNotes(req, res) {
    if (!isValidUUID(req.params.id)) {
      return res.status(400).json({ error: 'Invalid digitalBookId UUID format' });
    }
    try {
      const notes = await digitalService.listNotes(req.tenantId, req.user.userId, req.params.id);
      res.json(notes);
    } catch (err) {
      console.error('List notes error:', err);
      res.status(500).json({ error: 'Internal server error listing personal notes' });
    }
  }

  async createNote(req, res) {
    if (!isValidUUID(req.params.id)) {
      return res.status(400).json({ error: 'Invalid digitalBookId UUID format' });
    }
    const { pageNumber, noteText } = req.body;
    const page = parseInt(pageNumber, 10);
    if (isNaN(page) || page < 1 || page > 5000) {
      return res.status(400).json({ error: 'pageNumber must be an integer between 1 and 5000' });
    }
    if (!noteText || typeof noteText !== 'string' || !noteText.trim()) {
      return res.status(400).json({ error: 'noteText is required' });
    }
    try {
      const note = await digitalService.createNote(req.tenantId, req.user.userId, req.params.id, {
        pageNumber: page,
        noteText: noteText.trim().slice(0, 5000)
      }, req.ip);
      res.status(201).json(note);
    } catch (err) {
      console.error('Create note error:', err);
      res.status(500).json({ error: 'Internal server error creating personal note' });
    }
  }

  async deleteNote(req, res) {
    if (!isValidUUID(req.params.noteId)) {
      return res.status(400).json({ error: 'Invalid noteId UUID format' });
    }
    try {
      const deleted = await digitalService.deleteNote(req.tenantId, req.user.userId, req.params.noteId);
      res.json({ id: req.params.noteId, deleted });
    } catch (err) {
      console.error('Delete note error:', err);
      res.status(500).json({ error: 'Internal server error deleting personal note' });
    }
  }

  // --- Highlights ---
  async listHighlights(req, res) {
    if (!isValidUUID(req.params.id)) {
      return res.status(400).json({ error: 'Invalid digitalBookId UUID format' });
    }
    try {
      const highlights = await digitalService.listHighlights(req.tenantId, req.user.userId, req.params.id);
      res.json(highlights);
    } catch (err) {
      console.error('List highlights error:', err);
      res.status(500).json({ error: 'Internal server error listing highlights' });
    }
  }

  async createHighlight(req, res) {
    if (!isValidUUID(req.params.id)) {
      return res.status(400).json({ error: 'Invalid digitalBookId UUID format' });
    }
    const { pageNumber, highlightedText, color } = req.body;
    const page = parseInt(pageNumber, 10);
    if (isNaN(page) || page < 1 || page > 5000) {
      return res.status(400).json({ error: 'pageNumber must be an integer between 1 and 5000' });
    }
    if (!highlightedText || typeof highlightedText !== 'string' || !highlightedText.trim()) {
      return res.status(400).json({ error: 'highlightedText is required' });
    }
    try {
      const highlight = await digitalService.createHighlight(req.tenantId, req.user.userId, req.params.id, {
        pageNumber: page,
        highlightedText: highlightedText.trim().slice(0, 1000),
        color: ['yellow', 'green', 'blue', 'purple', 'rose'].includes(color) ? color : 'yellow'
      }, req.ip);
      res.status(201).json(highlight);
    } catch (err) {
      console.error('Create highlight error:', err);
      res.status(500).json({ error: 'Internal server error creating highlight' });
    }
  }

  async deleteHighlight(req, res) {
    if (!isValidUUID(req.params.highlightId)) {
      return res.status(400).json({ error: 'Invalid highlightId UUID format' });
    }
    try {
      const deleted = await digitalService.deleteHighlight(req.tenantId, req.user.userId, req.params.highlightId);
      res.json({ id: req.params.highlightId, deleted });
    } catch (err) {
      console.error('Delete highlight error:', err);
      res.status(500).json({ error: 'Internal server error deleting highlight' });
    }
  }

  // --- In-Book Search ---
  async searchBook(req, res) {
    if (!isValidUUID(req.params.id)) {
      return res.status(400).json({ error: 'Invalid digitalBookId UUID format' });
    }
    const query = (req.query.q || req.query.query || '').trim().slice(0, 200);
    try {
      const searchResults = await digitalService.searchBookContent(req.tenantId, req.params.id, query);
      res.json(searchResults);
    } catch (err) {
      console.error('Search book content error:', err);
      res.status(500).json({ error: 'Internal server error searching book content' });
    }
  }

  // --- AI Reading Assistant ---
  async aiAssist(req, res) {
    if (!isValidUUID(req.params.id)) {
      return res.status(400).json({ error: 'Invalid sessionId UUID format' });
    }
    const { action, prompt, selectedText, chapterNumber } = req.body;
    try {
      const result = await digitalService.aiAssist(req.tenantId, req.user.userId, req.params.id, {
        action: ['summarize_chapter', 'explain_concept', 'generate_quiz', 'ask_question'].includes(action) ? action : 'ask_question',
        prompt: prompt ? String(prompt).slice(0, 500) : '',
        selectedText: selectedText ? String(selectedText).slice(0, 500) : '',
        chapterNumber: chapterNumber ? Math.max(1, Math.min(5000, parseInt(chapterNumber, 10))) : 1
      });
      if (result.error) {
        return res.status(result.status || 403).json({ error: result.error });
      }
      res.json(result);
    } catch (err) {
      console.error('AI reading assistant error:', err);
      res.status(500).json({ error: 'Internal server error executing AI reading assistant task' });
    }
  }

  // --- Secure Book Download Gate ---
  async downloadBook(req, res) {
    if (!isValidUUID(req.params.id)) {
      return res.status(400).json({ error: 'Invalid digitalBookId UUID format' });
    }
    try {
      const result = await digitalService.downloadBook(req.tenantId, req.user.userId, req.params.id, req.ip);
      if (result.error) {
        return res.status(result.status || 403).json({ error: result.error });
      }
      res.json(result);
    } catch (err) {
      console.error('Download DRM book error:', err);
      res.status(500).json({ error: 'Internal server error processing download request' });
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
