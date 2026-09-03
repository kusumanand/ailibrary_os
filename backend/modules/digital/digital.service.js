const digitalRepository = require('./digital.repository');
const { logAction } = require('../../utils/audit');

/**
 * Digital Service
 * Single Responsibility: Business logic for digital licensing, DRM reading sessions, seat leasing, and exports.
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
      details: { title: data.title, author: data.author, maxSeats: data.maxSeats },
      ipAddress: ip
    });
    return digitalBook;
  }

  async createSession(tenantId, userId, digitalBookId, ip) {
    await digitalRepository.recycleExpiredSessions(tenantId);
    const result = await digitalRepository.createOrReattachSession(tenantId, userId, digitalBookId);

    if (result.notFound) {
      return { error: 'Digital publication not found', status: 404 };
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
      details: { digitalBookId, token: result.session.token },
      ipAddress: ip
    });

    return { message: 'DRM reading session initiated', session: result.session, status: 201 };
  }

  async updateHeartbeat(sessionId, tenantId, userId, currentPage, readingPercent) {
    const session = await digitalRepository.updateHeartbeat(sessionId, tenantId, userId, currentPage, readingPercent);
    if (!session) {
      return { error: 'Active reading session not found or expired', status: 404 };
    }
    return session;
  }

  async endSession(sessionId, tenantId, userId) {
    const ended = await digitalRepository.endSession(sessionId, tenantId, userId);
    return { id: sessionId, ended };
  }

  async getSessionContent(sessionId, tenantId, userId) {
    const sess = await digitalRepository.getSessionContent(sessionId, tenantId, userId);
    if (!sess) {
      return { error: 'Unauthorized or expired DRM session token', status: 403 };
    }

    const watermarkText = `DRM PROTECTED — ${sess.tenantName} — ${sess.userEmail} — TOKEN:${sess.token.slice(-8)}`;

    return {
      sessionId: sess.id,
      title: sess.bookTitle,
      author: sess.bookAuthor,
      currentPage: sess.currentPage,
      expiresAt: sess.expiresAt,
      watermarkText: sess.watermarkEnabled ? watermarkText : null,
      contentSnippet: `Chapter ${sess.currentPage}: Encrypted DRM Protected Content Stream for ${sess.bookTitle}. Unauthorized distribution is strictly monitored by audit logs.`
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
