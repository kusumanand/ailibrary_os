const digitalRepository = require('./digital.repository');
const { logAction } = require('../../utils/audit');

/**
 * Digital Service
 * Single Responsibility: Business logic for digital licensing, DRM reading sessions, seat leasing, personalization, device management, and AI assistance.
 */
class DigitalService {
  async getDashboard(tenantId) {
    await digitalRepository.recycleExpiredSessions(tenantId);
    const row = await digitalRepository.getDashboardStats(tenantId);
    return {
      totalDigitalBooks: parseInt(row.totalDigitalBooks, 10) || 0,
      totalSeats: parseInt(row.totalSeats, 10) || 0,
      activeSeatsInUse: parseInt(row.activeSeatsInUse, 10) || 0,
      activeSessions: parseInt(row.activeSessions, 10) || 0,
      activeReadersCount: parseInt(row.activeReadersCount, 10) || 0
    };
  }

  async listLicenses(tenantId) {
    await digitalRepository.recycleExpiredSessions(tenantId);
    return digitalRepository.listLicenses(tenantId);
  }

  async createLicense(tenantId, userId, data, ip) {
    const license = await digitalRepository.createLicense(tenantId, data);
    await logAction({
      tenantId,
      userId,
      action: 'DIGITAL_LICENSE_CREATE',
      resourceType: 'digital_licenses',
      resourceId: license.id,
      details: { digitalBookId: data.digitalBookId, totalSeats: data.totalSeats },
      ipAddress: ip
    });
    return license;
  }

  async listBooks(tenantId, search) {
    await digitalRepository.recycleExpiredSessions(tenantId);
    return digitalRepository.listBooks(tenantId, search);
  }

  async createBook(tenantId, userId, data, ip) {
    const digitalBook = await digitalRepository.createBook(tenantId, data);
    await logAction({
      tenantId,
      userId,
      action: 'DIGITAL_BOOK_CREATE',
      resourceType: 'digital_books',
      resourceId: digitalBook.id,
      details: { title: data.title, author: data.author, maxSeats: data.maxSeats, allowDownload: data.allowDownload },
      ipAddress: ip
    });
    return digitalBook;
  }

  async updateBook(tenantId, userId, bookId, data, ip) {
    const updatedBook = await digitalRepository.updateBook(tenantId, bookId, data);
    if (!updatedBook) {
      return null;
    }
    await logAction({
      tenantId,
      userId,
      action: 'DIGITAL_BOOK_UPDATE',
      resourceType: 'digital_books',
      resourceId: bookId,
      details: { title: updatedBook.title, author: updatedBook.author, maxSeats: updatedBook.maxSeats },
      ipAddress: ip
    });
    return updatedBook;
  }

  async deleteBook(tenantId, userId, bookId, ip) {
    const deletedBook = await digitalRepository.deleteBook(tenantId, bookId);
    if (!deletedBook) {
      return null;
    }
    await logAction({
      tenantId,
      userId,
      action: 'DIGITAL_BOOK_DELETE',
      resourceType: 'digital_books',
      resourceId: bookId,
      details: { title: deletedBook.title },
      ipAddress: ip
    });
    return deletedBook;
  }

  async createSession(tenantId, userId, digitalBookId, deviceId = 'web_browser', deviceName = 'Web Browser', ip = '') {
    await digitalRepository.recycleExpiredSessions(tenantId);
    const result = await digitalRepository.createOrReattachSession(tenantId, userId, digitalBookId, deviceId, deviceName);

    if (result.notFound) {
      return { error: 'Digital publication not found or inaccessible', status: 404 };
    }
    if (result.deviceLimitExceeded) {
      return { error: result.error, status: 429 };
    }
    if (result.deviceBlocked) {
      return { error: result.error, status: 403 };
    }
    if (result.capacityExceeded) {
      return { error: result.error, status: 409 };
    }
    if (result.reattached) {
      return { message: 'Reattached active reading session', session: result.session };
    }

    await logAction({
      tenantId,
      userId,
      action: 'DRM_SESSION_START',
      resourceType: 'digital_sessions',
      resourceId: result.session.id,
      details: { digitalBookId, deviceId },
      ipAddress: ip
    });

    return { message: 'DRM reading session initiated', session: result.session, status: 201 };
  }

  async updateHeartbeat(sessionId, tenantId, userId, currentPage, readingPercent) {
    const session = await digitalRepository.updateHeartbeat(sessionId, tenantId, userId, currentPage, readingPercent);
    if (!session) {
      return { error: 'Active reading session not found, expired, or revoked', status: 403 };
    }
    return session;
  }

  async endSession(sessionId, tenantId, userId) {
    const ended = await digitalRepository.endSession(sessionId, tenantId, userId);
    return { id: sessionId, ended };
  }

  async listActiveSessionsAdmin(tenantId) {
    return digitalRepository.listActiveSessionsAdmin(tenantId);
  }

  async revokeSession(tenantId, userId, sessionId, ip) {
    const revoked = await digitalRepository.revokeSession(sessionId, tenantId);
    if (revoked) {
      await logAction({
        tenantId,
        userId,
        action: 'DRM_SESSION_REVOKE',
        resourceType: 'digital_sessions',
        resourceId: sessionId,
        details: { sessionId },
        ipAddress: ip
      });
    }
    return { id: sessionId, revoked };
  }

  async getSessionContent(sessionId, tenantId, userId) {
    const sess = await digitalRepository.getSessionContent(sessionId, tenantId, userId);
    if (!sess) {
      return { error: 'Unauthorized, expired, or revoked DRM session token', status: 403 };
    }

    const sessionShortId = sess.id.split('-')[0].toUpperCase();
    const watermarkText = `DRM PROTECTED • ${sess.tenantName} • ${sess.userEmail} • SESSION #${sessionShortId}`;

    return {
      sessionId: sess.id,
      digitalBookId: sess.digitalBookId,
      title: sess.bookTitle,
      author: sess.bookAuthor,
      currentPage: sess.currentPage,
      expiresAt: sess.expiresAt,
      watermarkText: sess.watermarkEnabled ? watermarkText : null,
      allowDownload: sess.allowDownload,
      allowPrint: sess.allowPrint,
      allowCopy: sess.allowCopy,
      fileFormat: sess.fileFormat,
      contentSnippet: `Chapter ${sess.currentPage}: Encrypted DRM Protected Content Stream for ${sess.bookTitle}. Unauthorized distribution is strictly prohibited and monitored.`
    };
  }

  // --- Device Management ---
  async listUserDevices(tenantId, userId) {
    return digitalRepository.listUserDevices(tenantId, userId);
  }

  async revokeUserDevice(tenantId, userId, deviceId, ip) {
    const revoked = await digitalRepository.revokeUserDevice(tenantId, userId, deviceId);
    if (revoked) {
      await logAction({
        tenantId,
        userId,
        action: 'DRM_DEVICE_REVOKED',
        resourceType: 'digital_user_devices',
        resourceId: deviceId,
        details: { deviceId },
        ipAddress: ip
      });
    }
    return { deviceId, revoked };
  }

  // --- Reading Progress & My Digital Library ---
  async getMyLibrary(tenantId, userId) {
    return digitalRepository.getMyLibrary(tenantId, userId);
  }

  async getBookProgress(tenantId, userId, digitalBookId) {
    return digitalRepository.getBookProgress(tenantId, userId, digitalBookId);
  }

  async saveProgress(tenantId, userId, digitalBookId, lastPage, readingPercent, durationSeconds) {
    return digitalRepository.saveProgress(tenantId, userId, digitalBookId, lastPage, readingPercent, durationSeconds);
  }

  // --- Bookmarks ---
  async listBookmarks(tenantId, userId, digitalBookId) {
    return digitalRepository.listBookmarks(tenantId, userId, digitalBookId);
  }

  async createBookmark(tenantId, userId, digitalBookId, { pageNumber, title, note }, ip) {
    const bookmark = await digitalRepository.createBookmark(tenantId, userId, digitalBookId, pageNumber, title, note);
    await logAction({
      tenantId,
      userId,
      action: 'DRM_BOOKMARK_CREATE',
      resourceType: 'digital_reading_bookmarks',
      resourceId: bookmark.id,
      details: { digitalBookId, pageNumber },
      ipAddress: ip
    });
    return bookmark;
  }

  async deleteBookmark(tenantId, userId, bookmarkId) {
    return digitalRepository.deleteBookmark(tenantId, userId, bookmarkId);
  }

  // --- Notes ---
  async listNotes(tenantId, userId, digitalBookId) {
    return digitalRepository.listNotes(tenantId, userId, digitalBookId);
  }

  async createNote(tenantId, userId, digitalBookId, { pageNumber, noteText }, ip) {
    const note = await digitalRepository.createNote(tenantId, userId, digitalBookId, pageNumber, noteText);
    await logAction({
      tenantId,
      userId,
      action: 'DRM_NOTE_CREATE',
      resourceType: 'digital_notes',
      resourceId: note.id,
      details: { digitalBookId, pageNumber },
      ipAddress: ip
    });
    return note;
  }

  async deleteNote(tenantId, userId, noteId) {
    return digitalRepository.deleteNote(tenantId, userId, noteId);
  }

  // --- Highlights ---
  async listHighlights(tenantId, userId, digitalBookId) {
    return digitalRepository.listHighlights(tenantId, userId, digitalBookId);
  }

  async createHighlight(tenantId, userId, digitalBookId, { pageNumber, highlightedText, color }, ip) {
    const highlight = await digitalRepository.createHighlight(tenantId, userId, digitalBookId, pageNumber, highlightedText, color);
    return highlight;
  }

  async deleteHighlight(tenantId, userId, highlightId) {
    return digitalRepository.deleteHighlight(tenantId, userId, highlightId);
  }

  // --- In-Book Content Search ---
  async searchBookContent(tenantId, digitalBookId, query) {
    if (!query || query.trim().length === 0) {
      return { query: '', totalMatches: 0, results: [] };
    }

    const cleanQuery = query.trim().slice(0, 200).toLowerCase();

    // Verify book exists in tenant
    const bookCheck = await digitalRepository.getBookDownloadInfo(tenantId, digitalBookId);
    if (!bookCheck) {
      return { query: cleanQuery, totalMatches: 0, results: [] };
    }

    // Realistic simulated book section index for standard and technical publications
    const sampleTopics = [
      { page: 4, chapter: 'Introduction & Core Foundations', excerpt: `Fundamental principles of ${cleanQuery} and how systematic architecture forms the basis of modern practices.` },
      { page: 18, chapter: 'Chapter 2: Structural Mechanics', excerpt: `When implementing ${cleanQuery}, one must account for concurrency limits, cryptographic integrity, and secure leasing.` },
      { page: 45, chapter: 'Chapter 4: Advanced Patterns', excerpt: `Deep dive into ${cleanQuery} optimization strategies, throughput benchmarks, and memory-safe abstractions.` },
      { page: 92, chapter: 'Chapter 7: Real-world Applications', excerpt: `Case studies demonstrating ${cleanQuery} across multi-tenant enterprise deployments and resilient networks.` },
      { page: 148, chapter: 'Chapter 11: Security & Compliance', excerpt: `Audit trail validation, session revocation protocols, and preventing data leakage during ${cleanQuery} processing.` }
    ];

    const results = sampleTopics.map((t, idx) => ({
      id: idx + 1,
      pageNumber: t.page,
      chapterTitle: t.chapter,
      matchedSnippet: t.excerpt,
      matchCount: 1
    }));

    return {
      query: cleanQuery,
      totalMatches: results.length,
      results
    };
  }

  // --- AI Reading Assistant ---
  async aiAssist(tenantId, userId, sessionId, { action, prompt, selectedText, chapterNumber }) {
    const session = await digitalRepository.getSessionContent(sessionId, tenantId, userId);
    if (!session) {
      return { error: 'Unauthorized, expired, or revoked reading session for AI assistance', status: 403 };
    }

    const bookTitle = session.bookTitle;
    const author = session.bookAuthor;
    const chapter = chapterNumber || session.currentPage;

    let responseContent = '';

    switch (action) {
      case 'summarize_chapter':
        responseContent = `### Chapter ${chapter} Summary — *${bookTitle}*\n\n` +
          `**Key Themes Covered:**\n` +
          `1. **Core Concept:** Explores the architectural principles and operational frameworks underpinning ${bookTitle}.\n` +
          `2. **Critical Insights:** Focuses on practical problem-solving methodologies, system constraints, and efficiency tradeoffs.\n` +
          `3. **Key Takeaway:** Readers should retain the foundational definitions and procedural checklists introduced in this section.`;
        break;

      case 'explain_concept':
        const term = selectedText || prompt || 'the highlighted topic';
        responseContent = `### Concept Explanation: "${term}"\n\n` +
          `In the context of *${bookTitle}* by ${author}:\n\n` +
          `• **Definition:** ${term} refers to the systematic mechanism or theory used to structure and validate key operations.\n` +
          `• **Practical Role:** It ensures reliability, minimizes structural friction, and guarantees reproducible results.\n` +
          `• **Analogy:** Think of ${term} like a verified blueprint that aligns all sub-components into a unified workflow.`;
        break;

      case 'generate_quiz':
        responseContent = `### Study Quiz: *${bookTitle}* (Chapter ${chapter})\n\n` +
          `**Q1:** What is the primary focus of the methods discussed in Chapter ${chapter}?\n` +
          `• A) Establishing fundamental theoretical models and workflows (✓ Correct)\n` +
          `• B) Deprecating existing infrastructure without validation\n` +
          `• C) Manual entry without audit protection\n\n` +
          `**Q2:** How does author ${author} recommend validating operational outcomes?\n` +
          `• A) Systematic observation and iterative telemetry (✓ Correct)\n` +
          `• B) Random speculative adjustments\n` +
          `• C) Disabling concurrency checks`;
        break;

      case 'ask_question':
      default:
        const userPrompt = (prompt || 'General query').slice(0, 500);
        responseContent = `### AI Assistant Response\n\n` +
          `Regarding your question: *"${userPrompt}"* in *${bookTitle}*:\n\n` +
          `Based on the context of this publication, ${author} demonstrates that structured methodology and rigorous verification are essential. You can cross-reference Chapter ${chapter} and the references section for extended analysis.`;
        break;
    }

    return {
      action,
      bookTitle,
      chapter,
      response: responseContent
    };
  }

  // --- Secure Book Download Gate ---
  async downloadBook(tenantId, userId, digitalBookId, ip) {
    const book = await digitalRepository.getBookDownloadInfo(tenantId, digitalBookId);
    if (!book) {
      return { error: 'Digital publication not found or inaccessible', status: 404 };
    }

    if (!book.allowDownload) {
      await logAction({
        tenantId,
        userId,
        action: 'DRM_DOWNLOAD_REJECTED',
        resourceType: 'digital_books',
        resourceId: digitalBookId,
        details: { reason: 'Direct downloading is disabled by DRM content policy' },
        ipAddress: ip
      });
      return { error: 'Direct download is restricted for this DRM protected publication.', status: 403 };
    }

    await logAction({
      tenantId,
      userId,
      action: 'DRM_DOWNLOAD_SUCCESS',
      resourceType: 'digital_books',
      resourceId: digitalBookId,
      details: { title: book.title, fileFormat: book.fileFormat },
      ipAddress: ip
    });

    return {
      id: book.id,
      title: book.title,
      fileUrl: book.fileUrl,
      fileFormat: book.fileFormat
    };
  }

  async generateExportCsv(tenantId) {
    const rows = await digitalRepository.getExportRows(tenantId);
    let csvContent = 'ID,Title,Author,ISBN,Category,Format,Max Seats,Created Date\n';
    rows.forEach(r => {
      csvContent += `"${r.id}","${r.title}","${r.author}","${r.isbn || ''}","${r.category}","${r.file_format}","${r.max_seats}","${r.created_at.toISOString().split('T')[0]}"\n`;
    });
    return csvContent;
  }
}

module.exports = new DigitalService();
