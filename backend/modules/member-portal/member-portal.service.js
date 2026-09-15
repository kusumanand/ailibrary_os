const bcrypt = require('bcryptjs');
const memberPortalRepository = require('./member-portal.repository');
const { logAction } = require('../../utils/audit');

/**
 * Member Portal Service
 * Single Responsibility: Business logic for member self-service, renewals, wallet settlements, tickets, reviews, and security.
 */
class MemberPortalService {
  async getDashboard(memberId, tenantId) {
    const data = await memberPortalRepository.getDashboardData(memberId, tenantId);
    if (!data) {
      return { error: 'Member not found', status: 404 };
    }
    return { data };
  }

  async getLoans(memberId, tenantId) {
    return memberPortalRepository.getMemberLoans(memberId, tenantId);
  }

  async renewLoan(loanId, memberId, tenantId, ip) {
    const result = await memberPortalRepository.renewLoanTx(loanId, memberId, tenantId);
    if (result.notFound) {
      return { error: 'Loan record not found or access denied.', status: 404 };
    }
    if (result.error) {
      return { error: result.error, status: result.status || 400 };
    }

    await logAction({
      tenantId,
      userId: memberId,
      action: 'MEMBER_BOOK_RENEW',
      resourceType: 'circulation_records',
      resourceId: loanId,
      details: { newDueDate: result.newDueDate },
      ipAddress: ip
    });

    return {
      message: `Book renewed successfully! New due date is ${new Date(result.newDueDate).toLocaleDateString()}`,
      newDueDate: result.newDueDate,
      remainingRenewals: 3 - (result.renewalsUsed + 1)
    };
  }

  async getWishlist(memberId, tenantId) {
    return memberPortalRepository.getWishlist(memberId, tenantId);
  }

  async addToWishlist(memberId, tenantId, bookId) {
    const item = await memberPortalRepository.addToWishlist(memberId, tenantId, bookId);
    if (!item) {
      return { message: 'Book is already in your wishlist.' };
    }
    return { message: 'Added to your wishlist!', item, status: 201 };
  }

  async removeFromWishlist(memberId, tenantId, bookId) {
    await memberPortalRepository.removeFromWishlist(memberId, tenantId, bookId);
    return { message: 'Removed from wishlist' };
  }

  async getFines(memberId, tenantId) {
    return memberPortalRepository.getFines(memberId, tenantId);
  }

  async payFine(circulationId, memberId, tenantId, { paymentMethod = 'online_wallet', amount }, ip) {
    const result = await memberPortalRepository.payFineTx(circulationId, memberId, tenantId, paymentMethod, amount);
    if (result.notFound) {
      return { error: 'Fine record not found or access denied.', status: 404 };
    }
    if (result.error) {
      return { error: result.error, status: result.status || 400 };
    }

    await logAction({
      tenantId,
      userId: memberId,
      action: 'MEMBER_FINE_PAID',
      resourceType: 'member_payments',
      resourceId: result.receipt.id,
      details: { receiptNumber: result.receiptNum, amount: result.payAmount, paymentMethod },
      ipAddress: ip
    });

    return {
      message: `Payment of ₹${result.payAmount.toFixed(2)} recorded successfully!`,
      receipt: result.receipt
    };
  }

  async getReadingHistory(memberId, tenantId, page, limit) {
    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 15, 1), 50);
    const offset = (pageNum - 1) * limitNum;

    const { total, rows } = await memberPortalRepository.getReadingHistory(memberId, tenantId, limitNum, offset);
    return {
      data: rows,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum)
      }
    };
  }

  async getSupportTickets(memberId, tenantId) {
    return memberPortalRepository.getSupportTickets(memberId, tenantId);
  }

  async createSupportTicket(tenantId, memberId, data) {
    return memberPortalRepository.createSupportTicket(tenantId, memberId, data);
  }

  async getTicketDetail(ticketId, memberId, tenantId) {
    const detail = await memberPortalRepository.getTicketDetail(ticketId, memberId, tenantId);
    if (!detail) {
      return { error: 'Ticket not found', status: 404 };
    }
    return detail;
  }

  async replyToTicket(ticketId, memberId, tenantId, message) {
    const reply = await memberPortalRepository.replyToTicket(ticketId, memberId, tenantId, message);
    if (!reply) {
      return { error: 'Ticket not found', status: 404 };
    }
    return reply;
  }

  async changePassword(memberId, tenantId, { currentPassword, newPassword }, ip) {
    const currentHash = await memberPortalRepository.getUserPasswordHash(memberId, tenantId);
    if (!currentHash) {
      return { error: 'User not found', status: 404 };
    }

    const valid = await bcrypt.compare(currentPassword, currentHash);
    if (!valid) {
      return { error: 'Current password does not match.', status: 400 };
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await memberPortalRepository.updateUserPassword(memberId, tenantId, newHash);

    await logAction({
      tenantId,
      userId: memberId,
      action: 'MEMBER_PASSWORD_CHANGED',
      resourceType: 'users',
      resourceId: memberId,
      details: { changedAt: new Date().toISOString() },
      ipAddress: ip
    });

    return { message: 'Password updated successfully!' };
  }

  async getBookReviews(bookId, tenantId) {
    return memberPortalRepository.getBookReviews(bookId, tenantId);
  }

  async submitBookReview(bookId, memberId, tenantId, data) {
    return memberPortalRepository.submitBookReview(bookId, memberId, tenantId, data);
  }

  async getRecommendations(memberId, tenantId) {
    return memberPortalRepository.getPersonalizedRecommendations(memberId, tenantId);
  }

  async getPreferences(memberId, tenantId) {
    return memberPortalRepository.getPreferences(memberId, tenantId);
  }

  async updatePreferences(memberId, tenantId, preferences, ip) {
    const updated = await memberPortalRepository.updatePreferences(memberId, tenantId, preferences);
    await logAction({
      tenantId,
      userId: memberId,
      action: 'MEMBER_PREFERENCES_UPDATE',
      resourceType: 'notification_preferences',
      resourceId: memberId,
      details: preferences,
      ipAddress: ip
    });
    return updated;
  }
}

module.exports = new MemberPortalService();

