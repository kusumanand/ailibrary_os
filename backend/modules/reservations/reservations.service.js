const reservationsRepository = require('./reservations.repository');
const { logAction } = require('../../utils/audit');

/**
 * Reservations Service
 * Single Responsibility: Business logic, queue validations, availability checks, communication events, and audit logging for reservations.
 */
class ReservationsService {
  async createReservation(tenantId, userId, { bookId, memberId, pickupBranchId, copyId }, ip) {
    const bookExists = await reservationsRepository.checkBookExists(bookId, tenantId);
    if (!bookExists) {
      return { error: 'Book not found', status: 404 };
    }

    const availableCountTotal = await reservationsRepository.countAvailableCopies(bookId, tenantId);
    let transferRequired = false;

    if (pickupBranchId) {
      const availableAtPickup = await reservationsRepository.countAvailableCopies(bookId, tenantId, pickupBranchId);
      if (availableAtPickup > 0) {
        return {
          error: 'This book currently has available copies at the selected pickup branch — issue it directly.',
          status: 409
        };
      }
      if (availableCountTotal > 0) {
        transferRequired = true;
      }
    } else if (availableCountTotal > 0) {
      return {
        error: 'This book currently has available copies — issue it directly instead of reserving.',
        status: 409
      };
    }

    const hasDuplicate = await reservationsRepository.hasPendingReservation(bookId, memberId, tenantId);
    if (hasDuplicate) {
      return {
        error: 'A pending reservation for this book already exists for this member',
        status: 409
      };
    }

    const reservation = await reservationsRepository.createReservation(tenantId, bookId, memberId, pickupBranchId, copyId);

    const communicationService = require('../../services/communicationService');
    const bookTitle = await reservationsRepository.getBookTitle(bookId);
    communicationService.emitEvent('RESERVATION_CREATED', {
      tenantId,
      userId: memberId,
      eventId: `evt_res_${reservation.id}`,
      category: 'circulation',
      variables: {
        book_title: bookTitle || 'Requested Book'
      }
    });

    await logAction({
      tenantId,
      userId,
      action: 'RESERVATION_CREATE',
      resourceType: 'reservations',
      resourceId: reservation.id,
      details: { bookId, memberId, pickupBranchId, copyId, transferRequired },
      ipAddress: ip
    });

    return { data: { ...reservation, transferRequired }, status: 201 };
  }

  async listReservations(tenantId, memberId = null, branchId = null) {
    return reservationsRepository.listReservations(tenantId, memberId, branchId);
  }

  async updateReservation(id, tenantId, userId, userRole, action, ip) {
    const existing = await reservationsRepository.getReservationById(id, tenantId);
    if (!existing) {
      return { error: 'Reservation not found', status: 404 };
    }
    if (existing.status !== 'pending') {
      return { error: `Reservation is already ${existing.status}`, status: 409 };
    }

    const isSelfService = userRole === 'member';
    if (isSelfService && action === 'cancel' && existing.member_id !== userId) {
      return { error: 'You can only cancel your own reservations', status: 403 };
    }

    const newStatus = action === 'fulfill' ? 'fulfilled' : 'cancelled';
    const updated = await reservationsRepository.updateReservationStatus(id, tenantId, newStatus);

    await logAction({
      tenantId,
      userId,
      action: action === 'fulfill' ? 'RESERVATION_FULFILL' : 'RESERVATION_CANCEL',
      resourceType: 'reservations',
      resourceId: id,
      details: {},
      ipAddress: ip
    });

    return { data: updated };
  }

  async approveReservation(id, tenantId, userId, ip) {
    const result = await reservationsRepository.approveReservation(id, tenantId);
    if (!result) {
      return { error: 'Pending reservation not found', status: 404 };
    }

    await logAction({
      tenantId,
      userId,
      action: 'RESERVATION_APPROVE',
      resourceType: 'reservations',
      resourceId: id,
      details: {},
      ipAddress: ip
    });

    return { data: result };
  }

  async rejectReservation(id, tenantId, userId, ip) {
    const result = await reservationsRepository.rejectReservation(id, tenantId);
    if (!result) {
      return { error: 'Reservation not found', status: 404 };
    }

    await logAction({
      tenantId,
      userId,
      action: 'RESERVATION_REJECT',
      resourceType: 'reservations',
      resourceId: id,
      details: {},
      ipAddress: ip
    });

    return { data: result };
  }

  async markReady(id, tenantId, userId, ip) {
    const result = await reservationsRepository.markReady(id, tenantId);
    if (!result) {
      return { error: 'Reservation not found', status: 404 };
    }

    const bookTitle = await reservationsRepository.getBookTitle(result.bookId);
    await reservationsRepository.createNotification(
      tenantId,
      result.memberId,
      'Book Ready for Pickup',
      `"${bookTitle || 'your reserved book'}" is now held at the circulation desk for your pickup.`
    );

    await logAction({
      tenantId,
      userId,
      action: 'RESERVATION_READY',
      resourceType: 'reservations',
      resourceId: id,
      details: {},
      ipAddress: ip
    });

    return { data: result };
  }

  async fulfillReservation(id, tenantId, userId, ip) {
    const result = await reservationsRepository.fulfillReservation(id, tenantId);
    if (!result) {
      return { error: 'Reservation not found or already fulfilled', status: 404 };
    }

    await logAction({
      tenantId,
      userId,
      action: 'RESERVATION_FULFILL',
      resourceType: 'reservations',
      resourceId: id,
      details: {},
      ipAddress: ip
    });

    return { data: result };
  }

  async notifyReservation(id, tenantId, userId, ip) {
    const item = await reservationsRepository.getReservationForNotification(id, tenantId);
    if (!item) {
      return { error: 'Reservation not found', status: 404 };
    }

    await reservationsRepository.createNotification(
      tenantId,
      item.memberId,
      'Reserved Book Ready for Pickup',
      `Your reserved book "${item.bookTitle}" is now available for collection at the circulation desk.`
    );

    await logAction({
      tenantId,
      userId,
      action: 'RESERVATION_NOTIFY',
      resourceType: 'reservations',
      resourceId: id,
      details: { memberId: item.memberId, bookTitle: item.bookTitle },
      ipAddress: ip
    });

    return {
      data: {
        success: true,
        message: `Notification sent to ${item.memberName} (${item.email}) successfully.`
      }
    };
  }
}

module.exports = new ReservationsService();
