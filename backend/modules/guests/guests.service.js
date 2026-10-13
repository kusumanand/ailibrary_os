const guestRepo = require('./guests.repository');
const { logAction } = require('../../utils/audit');

/**
 * Guest Service
 * Domain business logic, audit telemetry, and workflow coordination.
 */
class GuestService {
  async getMetrics(tenantId, branchId = null) {
    return guestRepo.getMetrics(tenantId, branchId);
  }

  async listVisitors({ tenantId, search, status, guestType, effectiveBranchId, page = 1, limit = 50 }) {
    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 200);
    const offset = (pageNum - 1) * limitNum;

    const visitors = await guestRepo.listVisitors({
      tenantId,
      search,
      status,
      guestType,
      effectiveBranchId,
      limit: limitNum,
      offset
    });

    return { visitors, total: visitors.length };
  }

  async registerWalkIn(tenantId, userId, payload) {
    const {
      fullName,
      email,
      phone,
      guestType,
      institution,
      permittedAreas,
      branchId,
      validHours,
      autoCheckIn,
      checkInTime,
      checkOutTime,
      expectedCheckOutTime
    } = payload;

    const purposeOfVisit = payload.purposeOfVisit || payload.purpose;
    const identificationNumber = (payload.identificationNumber || payload.governmentId || payload.government_id || payload.idNumber || '').trim();
    const identificationType = (payload.identificationType || payload.idType || 'government_id').trim();

    if (!fullName || !fullName.trim()) {
      throw { statusCode: 400, message: 'Full name is required.' };
    }

    if (!purposeOfVisit || !purposeOfVisit.trim()) {
      throw { statusCode: 400, message: 'Purpose of visit is required.' };
    }

    if (!identificationNumber) {
      throw { statusCode: 400, message: 'Government ID is required for walk-in visitor registration.' };
    }

    let sanitizedPhone = null;
    if (phone !== undefined && phone !== null && String(phone).trim() !== '') {
      const raw = String(phone).trim();
      const digits = raw.replace(/\D/g, '');
      if (digits.length === 10) {
        sanitizedPhone = digits;
      } else if (digits.length === 11 && digits.startsWith('1')) {
        sanitizedPhone = digits.slice(1);
      } else if (digits.length >= 7 && digits.length <= 15) {
        sanitizedPhone = digits;
      } else {
        throw { statusCode: 400, message: 'Invalid phone number: Must be a valid 10-digit number.' };
      }
    }

    const guestCode = `GST-${Math.floor(1000 + Math.random() * 9000)}`;
    const hours = parseInt(validHours || 24, 10);

    const shouldCheckIn = autoCheckIn || Boolean(checkInTime);
    const checkInDate = checkInTime ? new Date(checkInTime) : (shouldCheckIn ? new Date() : null);
    const checkOutDate = checkOutTime ? new Date(checkOutTime) : (expectedCheckOutTime ? new Date(expectedCheckOutTime) : null);

    const isAlreadyCheckedOut = Boolean(checkOutTime && checkInDate);
    const initialStatus = isAlreadyCheckedOut ? 'checked_out' : (shouldCheckIn ? 'currently_inside' : 'scheduled');

    const guest = await guestRepo.createVisitor({
      tenantId,
      effectiveBranchId: branchId,
      guestCode,
      fullName,
      email,
      phone: sanitizedPhone || phone || null,
      guestType,
      institution,
      purposeOfVisit,
      permittedAreas,
      identificationType,
      identificationNumber,
      hours,
      status: initialStatus,
      validFrom: checkInDate || new Date(),
      validUntil: checkOutDate
    });

    if (shouldCheckIn) {
      const visitRes = await guestRepo.checkInVisitor(
        guest.id,
        tenantId,
        purposeOfVisit,
        userId,
        payload.notes || 'Walk-in desk registration',
        checkInDate
      );
      if (checkOutTime) {
        const outDate = new Date(checkOutTime);
        const durationMinutes = Math.max(1, Math.round((outDate - checkInDate) / (1000 * 60)));
        await guestRepo.checkOutVisit(visitRes.id, durationMinutes, outDate);
        await guestRepo.checkOutVisitorRecord(guest.id, tenantId);
      }
    }

    await logAction({
      tenantId,
      userId,
      action: 'GUEST_REGISTER',
      resourceType: 'guest_visitors',
      resourceId: guest.id,
      details: { guestCode, fullName, guestType: guest.guest_type, status: initialStatus }
    });

    return guest;
  }

  async getVisitorProfile(id, tenantId) {
    const guest = await guestRepo.getVisitorById(id, tenantId);
    if (!guest) {
      throw { statusCode: 404, message: 'Guest visitor record not found.' };
    }

    const timeline = await guestRepo.getVisitorTimeline(id, tenantId);
    return {
      guest,
      visits: timeline.visits,
      requests: timeline.requests,
      enquiries: timeline.enquiries
    };
  }

  async updateProfile(id, tenantId, userId, payload) {
    if (payload.phone !== undefined && payload.phone !== null && String(payload.phone).trim() !== '') {
      const digits = String(payload.phone).trim().replace(/\D/g, '');
      if (digits.length < 7 || digits.length > 15) {
        throw { statusCode: 400, message: 'Invalid phone number: Must be a valid phone number.' };
      }
    }

    const guest = await guestRepo.updateVisitorProfile(id, tenantId, payload);
    if (!guest) {
      throw { statusCode: 404, message: 'Guest not found' };
    }

    await logAction({
      tenantId,
      userId,
      action: 'GUEST_UPDATE',
      resourceType: 'guest_visitors',
      resourceId: id,
      details: { fullName: payload.fullName }
    });

    return guest;
  }

  async blockGuest(id, tenantId, userId, reason) {
    const guest = await guestRepo.updateStatus(id, tenantId, 'blocked');
    if (!guest) {
      throw { statusCode: 404, message: 'Guest not found' };
    }

    await logAction({
      tenantId,
      userId,
      action: 'GUEST_BLOCK',
      resourceType: 'guest_visitors',
      resourceId: id,
      details: { reason }
    });

    return guest;
  }

  async unblockGuest(id, tenantId, userId) {
    const guest = await guestRepo.updateStatus(id, tenantId, 'scheduled');
    if (!guest) {
      throw { statusCode: 404, message: 'Guest not found' };
    }

    await logAction({
      tenantId,
      userId,
      action: 'GUEST_UNBLOCK',
      resourceType: 'guest_visitors',
      resourceId: id,
      details: {}
    });

    return guest;
  }

  async convertToMember(id, tenantId, userId, { membershipType = 'standard' }) {
    const guest = await guestRepo.getVisitorById(id, tenantId);
    if (!guest) {
      throw { statusCode: 404, message: 'Guest not found.' };
    }

    if (guest.membership_status === 'converted' && guest.converted_member_id) {
      throw { statusCode: 400, message: 'Guest has already been converted to a member.' };
    }

    const memberEmail = guest.email || `${guest.guest_code.toLowerCase()}@member.local`;
    const memberName = guest.full_name;

    let memberId;
    const existingUser = await guestRepo.findUserByEmail(memberEmail, tenantId);
    if (existingUser) {
      memberId = existingUser.id;
    } else {
      memberId = await guestRepo.createMemberUser(tenantId, memberEmail, memberName);
    }

    await guestRepo.markConverted(id, tenantId, memberId);

    await guestRepo.createNotification(
      tenantId,
      memberId,
      'Welcome to Full Membership!',
      `Congratulations ${memberName}! Your guest account (${guest.guest_code}) has been upgraded to official library membership.`
    );

    await logAction({
      tenantId,
      userId,
      action: 'GUEST_CONVERT_MEMBER',
      resourceType: 'guest_visitors',
      resourceId: id,
      details: { memberId, memberEmail, guestCode: guest.guest_code }
    });

    return {
      message: `Guest ${guest.full_name} successfully converted to Member!`,
      memberId,
      membershipType
    };
  }

  async checkInGuest(id, tenantId, userId, notes, checkInTime = null) {
    const guest = await guestRepo.getVisitorById(id, tenantId);
    if (!guest) {
      throw { statusCode: 404, message: 'Guest not found.' };
    }

    if (guest.status === 'currently_inside') {
      throw { statusCode: 400, message: 'Guest is already checked inside.' };
    }

    const visit = await guestRepo.checkInVisitor(id, tenantId, guest.purpose_of_visit, userId, notes, checkInTime);

    await logAction({
      tenantId,
      userId,
      action: 'GUEST_CHECKIN',
      resourceType: 'guest_visitors',
      resourceId: id,
      details: { guestCode: guest.guest_code, fullName: guest.full_name, checkInTime: visit?.check_in_time }
    });

    return {
      message: `${guest.full_name} checked in successfully.`,
      visit
    };
  }

  async checkOutGuest(id, tenantId, userId, checkOutTime = null) {
    const guest = await guestRepo.getVisitorById(id, tenantId);
    if (!guest) {
      throw { statusCode: 404, message: 'Guest not found.' };
    }

    const activeVisit = await guestRepo.getActiveVisit(id, tenantId);
    const outTime = checkOutTime ? new Date(checkOutTime) : new Date();
    if (activeVisit) {
      const checkInTime = new Date(activeVisit.check_in_time);
      const durationMinutes = Math.max(1, Math.round((outTime - checkInTime) / (1000 * 60)));
      await guestRepo.checkOutVisit(activeVisit.id, durationMinutes, outTime);
    }

    await guestRepo.checkOutVisitorRecord(id, tenantId);

    await logAction({
      tenantId,
      userId,
      action: 'GUEST_CHECKOUT',
      resourceType: 'guest_visitors',
      resourceId: id,
      details: { guestCode: guest.guest_code, fullName: guest.full_name, checkOutTime: outTime }
    });

    return { message: `${guest.full_name} checked out successfully.` };
  }

  async generatePassPayload(id, tenantId, userId) {
    const g = await guestRepo.getVisitorWithDetails(id, tenantId);
    if (!g) {
      throw { statusCode: 404, message: 'Guest not found.' };
    }

    const passPayload = {
      guestCode: g.guest_code,
      fullName: g.full_name,
      guestType: g.guest_type,
      institution: g.institution,
      permittedAreas: g.permitted_areas,
      validUntil: g.valid_until,
      tenantName: g.tenant_name,
      branchName: g.branch_name || 'Main Branch',
      qrData: `PASS:${g.guest_code}:${g.tenant_id}`
    };

    await logAction({
      tenantId,
      userId,
      action: 'PASS_GENERATE',
      resourceType: 'guest_visitors',
      resourceId: id,
      details: { guestCode: g.guest_code }
    });

    return passPayload;
  }

  // --- Sub-Domain Services: Visits ---
  async listVisits(tenantId, branchId = null) {
    return guestRepo.listAllVisits(tenantId, branchId);
  }

  async recordVisit(tenantId, staffId, payload) {
    return guestRepo.logVisit({
      tenantId,
      guestId: payload.guestId,
      purpose: payload.purpose,
      staffId,
      notes: payload.notes
    });
  }

  async checkOutVisit(id, tenantId) {
    const visit = await guestRepo.completeVisit(id, tenantId);
    if (!visit) {
      throw { statusCode: 404, message: 'Visit record not found' };
    }
    return visit;
  }

  // --- Sub-Domain Services: Requests ---
  async listRequests(tenantId, branchId = null) {
    return guestRepo.listAllRequests(tenantId, branchId);
  }

  async createRequest(tenantId, payload) {
    return guestRepo.createRequest({
      tenantId,
      guestId: payload.guestId,
      guestName: payload.guestName,
      guestEmail: payload.guestEmail,
      requestType: payload.requestType,
      subject: payload.subject,
      details: payload.details,
      priority: payload.priority
    });
  }

  async updateRequest(id, tenantId, userId, payload) {
    const isResolved = ['approved', 'completed', 'resolved'].includes(payload.status);
    const request = await guestRepo.updateRequest(id, tenantId, {
      status: payload.status,
      responseNotes: payload.responseNotes,
      userId,
      isResolved
    });

    if (!request) {
      throw { statusCode: 404, message: 'Guest request not found.' };
    }
    return request;
  }

  // --- Sub-Domain Services: Enquiries ---
  async listEnquiries(tenantId, branchId = null) {
    return guestRepo.listAllEnquiries(tenantId, branchId);
  }

  async createEnquiry(tenantId, payload) {
    if (!payload.subject || !payload.message) {
      throw { statusCode: 400, message: 'Subject and message are required.' };
    }

    return guestRepo.createEnquiry({
      tenantId,
      guestId: payload.guestId,
      branchId: payload.branchId,
      guestName: payload.guestName,
      guestEmail: payload.guestEmail,
      guestPhone: payload.guestPhone,
      category: payload.category,
      subject: payload.subject,
      message: payload.message,
      priority: payload.priority
    });
  }

  async updateEnquiry(id, tenantId, payload) {
    const enquiry = await guestRepo.updateEnquiry(id, tenantId, payload);
    if (!enquiry) {
      throw { statusCode: 404, message: 'Enquiry not found.' };
    }
    return enquiry;
  }

  // --- Sub-Domain Services: Events & Workshops ---
  async listEvents(tenantId, branchId = null, status = null) {
    return guestRepo.listAllEvents(tenantId, branchId, status);
  }

  async getEventById(id, tenantId) {
    const event = await guestRepo.getEventById(id, tenantId);
    if (!event) {
      throw { statusCode: 404, message: 'Event not found.' };
    }
    return event;
  }

  async createEvent(tenantId, userId, payload) {
    if (!payload.title || !payload.startTime) {
      throw { statusCode: 400, message: 'Event title and start time are required.' };
    }

    const event = await guestRepo.createEvent({
      tenantId,
      branchId: payload.branchId,
      title: payload.title,
      description: payload.description,
      eventType: payload.eventType,
      location: payload.location,
      startTime: payload.startTime,
      endTime: payload.endTime,
      capacity: payload.capacity,
      status: payload.status,
      isPublic: payload.isPublic,
      createdBy: userId
    });

    await logAction({
      tenantId,
      userId,
      action: 'GUEST_EVENT_CREATE',
      resourceType: 'guest_events',
      resourceId: event.id,
      details: { title: event.title, startTime: event.start_time }
    }).catch(() => {});

    return event;
  }

  async updateEvent(id, tenantId, userId, payload) {
    const event = await guestRepo.updateEvent(id, tenantId, payload);
    if (!event) {
      throw { statusCode: 404, message: 'Event not found.' };
    }

    await logAction({
      tenantId,
      userId,
      action: 'GUEST_EVENT_UPDATE',
      resourceType: 'guest_events',
      resourceId: id,
      details: { title: payload.title, status: payload.status }
    }).catch(() => {});

    return event;
  }

  async deleteEvent(id, tenantId, userId) {
    const deleted = await guestRepo.deleteEvent(id, tenantId);
    if (!deleted) {
      throw { statusCode: 404, message: 'Event not found or could not be deleted.' };
    }

    await logAction({
      tenantId,
      userId,
      action: 'GUEST_EVENT_DELETE',
      resourceType: 'guest_events',
      resourceId: id,
      details: {}
    }).catch(() => {});

    return { success: true, message: 'Event deleted successfully.' };
  }

  // --- Sub-Domain Services: Activity Logs ---
  async listActivityLogs(tenantId, branchId = null) {
    return guestRepo.listActivityLogs(tenantId, branchId);
  }
}

module.exports = new GuestService();
