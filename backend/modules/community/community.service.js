const communityRepository = require('./community.repository');

/**
 * Community Service
 * Single Responsibility: Business logic for resource reviews and Ask-a-Librarian inquiry responses.
 */
class CommunityService {
  async getBookReviews(tenantId, bookId) {
    return communityRepository.getBookReviews(tenantId, bookId);
  }

  async createBookReview(tenantId, userId, data) {
    if (!data.bookId || !data.rating) {
      return { error: 'bookId and rating are required', status: 400 };
    }
    const review = await communityRepository.createBookReview(tenantId, userId, data);
    return { data: review, status: 201 };
  }

  async getInquiries(tenantId, user) {
    const userId = user.userId || user.id;
    const isStaff = ['tenant_admin', 'librarian', 'assistant_librarian', 'super_admin'].includes((user.role || '').toLowerCase());
    return communityRepository.getInquiries(tenantId, userId, isStaff);
  }

  async createInquiry(tenantId, userId, { subject, message }) {
    if (!subject || !message) {
      return { error: 'Subject and message are required', status: 400 };
    }
    const inquiry = await communityRepository.createInquiry(tenantId, userId, { subject, message });
    return { data: inquiry, status: 201 };
  }

  async respondToInquiry(tenantId, staffUserId, id, { response, status = 'resolved' }) {
    if (!response) {
      return { error: 'Response message is required', status: 400 };
    }
    const inquiry = await communityRepository.respondToInquiry(tenantId, id, staffUserId, response, status);
    if (!inquiry) {
      return { error: 'Inquiry ticket not found', status: 404 };
    }
    return { data: inquiry };
  }
}

module.exports = new CommunityService();
