const guestService = require('./guests.service');

/**
 * Guest Controller
 * Handles HTTP requests, extracts parameters, maps status codes, and returns responses.
 */
class GuestController {
  async getMetrics(req, res, next) {
    try {
      const rawBranch = req.query.branchId || req.branchId || null;
      const effectiveBranchId = (rawBranch && rawBranch !== 'all') ? rawBranch : null;
      const metrics = await guestService.getMetrics(req.tenantId, effectiveBranchId);
      res.json(metrics);
    } catch (err) {
      next(err);
    }
  }

  async listVisitors(req, res, next) {
    try {
      const { search, status, guestType, branchId, page, limit } = req.query;
      const rawBranch = branchId || req.branchId || null;
      const effectiveBranchId = (rawBranch && rawBranch !== 'all') ? rawBranch : null;

      const data = await guestService.listVisitors({
        tenantId: req.tenantId,
        search,
        status,
        guestType,
        effectiveBranchId,
        page,
        limit
      });

      res.json(data);
    } catch (err) {
      next(err);
    }
  }

  async registerVisitor(req, res, next) {
    try {
      const effectiveBranchId = req.body.branchId || req.branchId || null;
      const guest = await guestService.registerWalkIn(req.tenantId, req.user.userId, {
        ...req.body,
        branchId: effectiveBranchId
      });

      res.status(201).json({ message: 'Guest registered successfully', guest });
    } catch (err) {
      if (err.statusCode) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      next(err);
    }
  }

  async getVisitorProfile(req, res, next) {
    try {
      const profile = await guestService.getVisitorProfile(req.params.id, req.tenantId);
      res.json(profile);
    } catch (err) {
      if (err.statusCode) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      next(err);
    }
  }

  async updateProfile(req, res, next) {
    try {
      const guest = await guestService.updateProfile(req.params.id, req.tenantId, req.user.userId, req.body);
      res.json({ message: 'Guest profile updated.', guest });
    } catch (err) {
      if (err.statusCode) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      next(err);
    }
  }

  async blockGuest(req, res, next) {
    try {
      const guest = await guestService.blockGuest(req.params.id, req.tenantId, req.user.userId, req.body.reason);
      res.json({ message: 'Guest has been blocked.', guest });
    } catch (err) {
      if (err.statusCode) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      next(err);
    }
  }

  async unblockGuest(req, res, next) {
    try {
      const guest = await guestService.unblockGuest(req.params.id, req.tenantId, req.user.userId);
      res.json({ message: 'Guest has been unblocked.', guest });
    } catch (err) {
      if (err.statusCode) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      next(err);
    }
  }

  async convertMember(req, res, next) {
    try {
      const result = await guestService.convertToMember(req.params.id, req.tenantId, req.user.userId, req.body);
      res.json(result);
    } catch (err) {
      if (err.statusCode) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      next(err);
    }
  }

  async checkInGuest(req, res, next) {
    try {
      const { notes, checkInTime } = req.body || {};
      const result = await guestService.checkInGuest(req.params.id, req.tenantId, req.user.userId, notes, checkInTime);
      res.json(result);
    } catch (err) {
      if (err.statusCode) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      next(err);
    }
  }

  async checkOutGuest(req, res, next) {
    try {
      const { checkOutTime } = req.body || {};
      const result = await guestService.checkOutGuest(req.params.id, req.tenantId, req.user.userId, checkOutTime);
      res.json(result);
    } catch (err) {
      if (err.statusCode) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      next(err);
    }
  }

  async generatePass(req, res, next) {
    try {
      const pass = await guestService.generatePassPayload(req.params.id, req.tenantId, req.user.userId);
      res.json({ message: 'Visitor pass payload generated.', pass });
    } catch (err) {
      if (err.statusCode) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      next(err);
    }
  }

  // Sub-routes: Visits
  async listVisits(req, res, next) {
    try {
      const rawBranch = req.query.branchId || req.branchId || null;
      const effectiveBranchId = (rawBranch && rawBranch !== 'all') ? rawBranch : null;
      const visits = await guestService.listVisits(req.tenantId, effectiveBranchId);
      res.json({ visits });
    } catch (err) {
      next(err);
    }
  }

  async recordVisit(req, res, next) {
    try {
      const visit = await guestService.recordVisit(req.tenantId, req.user.userId, req.body);
      res.status(201).json({ message: 'Visit logged', visit });
    } catch (err) {
      next(err);
    }
  }

  async checkOutVisit(req, res, next) {
    try {
      const visit = await guestService.checkOutVisit(req.params.id, req.tenantId);
      res.json({ message: 'Checked out', visit });
    } catch (err) {
      if (err.statusCode) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      next(err);
    }
  }

  // Sub-routes: Requests
  async listRequests(req, res, next) {
    try {
      const rawBranch = req.query.branchId || req.branchId || null;
      const effectiveBranchId = (rawBranch && rawBranch !== 'all') ? rawBranch : null;
      const requests = await guestService.listRequests(req.tenantId, effectiveBranchId);
      res.json({ requests });
    } catch (err) {
      next(err);
    }
  }

  async createRequest(req, res, next) {
    try {
      const request = await guestService.createRequest(req.tenantId, req.body);
      res.status(201).json({ message: 'Request submitted successfully', request });
    } catch (err) {
      next(err);
    }
  }

  async updateRequest(req, res, next) {
    try {
      const request = await guestService.updateRequest(req.params.id, req.tenantId, req.user.userId, req.body);
      res.json({ message: `Request status updated to ${req.body.status}.`, request });
    } catch (err) {
      if (err.statusCode) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      next(err);
    }
  }

  // Sub-routes: Enquiries
  async listEnquiries(req, res, next) {
    try {
      const rawBranch = req.query.branchId || req.branchId || null;
      const effectiveBranchId = (rawBranch && rawBranch !== 'all') ? rawBranch : null;
      const enquiries = await guestService.listEnquiries(req.tenantId, effectiveBranchId);
      res.json({ enquiries });
    } catch (err) {
      next(err);
    }
  }

  async createEnquiry(req, res, next) {
    try {
      const enquiry = await guestService.createEnquiry(req.tenantId, req.body);
      res.status(201).json({ message: 'Enquiry created successfully.', enquiry });
    } catch (err) {
      if (err.statusCode) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      next(err);
    }
  }

  async updateEnquiry(req, res, next) {
    try {
      const enquiry = await guestService.updateEnquiry(req.params.id, req.tenantId, req.body);
      res.json({ message: 'Enquiry updated successfully.', enquiry });
    } catch (err) {
      if (err.statusCode) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      next(err);
    }
  }

  // Sub-routes: Events
  async listEvents(req, res, next) {
    try {
      const rawBranch = req.query.branchId || req.branchId || null;
      const effectiveBranchId = (rawBranch && rawBranch !== 'all') ? rawBranch : null;
      const status = req.query.status || null;
      const events = await guestService.listEvents(req.tenantId, effectiveBranchId, status);
      res.json({ events });
    } catch (err) {
      next(err);
    }
  }

  async getEvent(req, res, next) {
    try {
      const event = await guestService.getEventById(req.params.id, req.tenantId);
      res.json({ event });
    } catch (err) {
      if (err.statusCode) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      next(err);
    }
  }

  async createEvent(req, res, next) {
    try {
      const event = await guestService.createEvent(req.tenantId, req.user.userId, req.body);
      res.status(201).json({ message: 'Event scheduled successfully.', event });
    } catch (err) {
      if (err.statusCode) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      next(err);
    }
  }

  async updateEvent(req, res, next) {
    try {
      const event = await guestService.updateEvent(req.params.id, req.tenantId, req.user.userId, req.body);
      res.json({ message: 'Event updated successfully.', event });
    } catch (err) {
      if (err.statusCode) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      next(err);
    }
  }

  async deleteEvent(req, res, next) {
    try {
      const result = await guestService.deleteEvent(req.params.id, req.tenantId, req.user.userId);
      res.json(result);
    } catch (err) {
      if (err.statusCode) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      next(err);
    }
  }

  // Sub-routes: Activity Logs
  async listActivityLogs(req, res, next) {
    try {
      const rawBranch = req.query.branchId || req.branchId || null;
      const effectiveBranchId = (rawBranch && rawBranch !== 'all') ? rawBranch : null;
      const logs = await guestService.listActivityLogs(req.tenantId, effectiveBranchId);
      res.json({ logs });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new GuestController();
