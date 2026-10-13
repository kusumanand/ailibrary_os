const express = require('express');
const { authenticate, requireTenant, requirePermission } = require('../../middleware/rbac');
const guestController = require('./guests.controller');

// ─────────────────────────────────────────────────────────────────────────────
// 1. SUB-ROUTER: VISITS
// ─────────────────────────────────────────────────────────────────────────────
const guestVisitsRouter = express.Router();
guestVisitsRouter.use(authenticate, requireTenant);

guestVisitsRouter.get(
  ['/', '/all'],
  requirePermission('GUEST_VISIT_VIEW', 'GUEST_MANAGE'),
  (req, res, next) => guestController.listVisits(req, res, next)
);

guestVisitsRouter.post(
  ['/', '/check-in'],
  requirePermission('GUEST_VISIT_CREATE', 'GUEST_MANAGE'),
  (req, res, next) => guestController.recordVisit(req, res, next)
);

guestVisitsRouter.patch(
  ['/:id/check-out', '/:id'],
  requirePermission('GUEST_VISIT_UPDATE', 'GUEST_MANAGE'),
  (req, res, next) => guestController.checkOutVisit(req, res, next)
);

// ─────────────────────────────────────────────────────────────────────────────
// 2. SUB-ROUTER: REQUESTS
// ─────────────────────────────────────────────────────────────────────────────
const guestRequestsRouter = express.Router();
guestRequestsRouter.use(authenticate, requireTenant);

guestRequestsRouter.get(
  ['/', '/all'],
  requirePermission('GUEST_REQUEST_VIEW', 'GUEST_MANAGE'),
  (req, res, next) => guestController.listRequests(req, res, next)
);

guestRequestsRouter.post(
  ['/', '/create'],
  (req, res, next) => guestController.createRequest(req, res, next)
);

guestRequestsRouter.put(
  '/:id',
  requirePermission('GUEST_REQUEST_MANAGE', 'GUEST_MANAGE'),
  (req, res, next) => guestController.updateRequest(req, res, next)
);

// ─────────────────────────────────────────────────────────────────────────────
// 3. SUB-ROUTER: ENQUIRIES
// ─────────────────────────────────────────────────────────────────────────────
const guestEnquiriesRouter = express.Router();
guestEnquiriesRouter.use(authenticate, requireTenant);

guestEnquiriesRouter.get(
  ['/', '/all'],
  requirePermission('GUEST_ENQUIRY_VIEW', 'GUEST_MANAGE'),
  (req, res, next) => guestController.listEnquiries(req, res, next)
);

guestEnquiriesRouter.post(
  ['/', '/create'],
  (req, res, next) => guestController.createEnquiry(req, res, next)
);

guestEnquiriesRouter.patch(
  '/:id',
  requirePermission('GUEST_ENQUIRY_MANAGE', 'GUEST_MANAGE'),
  (req, res, next) => guestController.updateEnquiry(req, res, next)
);

// ─────────────────────────────────────────────────────────────────────────────
// 4. SUB-ROUTER: EVENTS
// ─────────────────────────────────────────────────────────────────────────────
const guestEventsRouter = express.Router();
guestEventsRouter.use(authenticate, requireTenant);

guestEventsRouter.get(
  ['/', '/all'],
  requirePermission('GUEST_EVENT_VIEW', 'GUEST_VIEW', 'GUEST_MANAGE'),
  (req, res, next) => guestController.listEvents(req, res, next)
);

guestEventsRouter.get(
  '/:id',
  requirePermission('GUEST_EVENT_VIEW', 'GUEST_VIEW', 'GUEST_MANAGE'),
  (req, res, next) => guestController.getEvent(req, res, next)
);

guestEventsRouter.post(
  ['/', '/create'],
  requirePermission('GUEST_EVENT_MANAGE', 'GUEST_CREATE', 'GUEST_MANAGE'),
  (req, res, next) => guestController.createEvent(req, res, next)
);

guestEventsRouter.put(
  '/:id',
  requirePermission('GUEST_EVENT_MANAGE', 'GUEST_UPDATE', 'GUEST_MANAGE'),
  (req, res, next) => guestController.updateEvent(req, res, next)
);

guestEventsRouter.patch(
  '/:id',
  requirePermission('GUEST_EVENT_MANAGE', 'GUEST_UPDATE', 'GUEST_MANAGE'),
  (req, res, next) => guestController.updateEvent(req, res, next)
);

guestEventsRouter.delete(
  '/:id',
  requirePermission('GUEST_EVENT_MANAGE', 'GUEST_UPDATE', 'GUEST_MANAGE'),
  (req, res, next) => guestController.deleteEvent(req, res, next)
);

// ─────────────────────────────────────────────────────────────────────────────
// 5. MAIN GUESTS ROUTER
// ─────────────────────────────────────────────────────────────────────────────
const guestsRouter = express.Router();
guestsRouter.use(authenticate, requireTenant);

// Telemetry & Metrics
guestsRouter.get(
  ['/metrics', '/reports'],
  requirePermission('GUEST_VIEW', 'GUEST_REPORT_VIEW', 'GUEST_MANAGE'),
  (req, res, next) => guestController.getMetrics(req, res, next)
);

// Guest Activity Trail
guestsRouter.get(
  ['/activity', '/activity-logs'],
  requirePermission('GUEST_ACTIVITY_VIEW', 'GUEST_VIEW', 'GUEST_MANAGE'),
  (req, res, next) => guestController.listActivityLogs(req, res, next)
);

// Search & Directory
guestsRouter.get(
  ['/', '/visitors'],
  requirePermission('GUEST_VIEW', 'GUEST_MANAGE'),
  (req, res, next) => guestController.listVisitors(req, res, next)
);

// Register Walk-In Guest
guestsRouter.post(
  ['/', '/visitors'],
  requirePermission('GUEST_CREATE', 'GUEST_MANAGE'),
  (req, res, next) => guestController.registerVisitor(req, res, next)
);

// Guest Details & History
guestsRouter.get(
  ['/:id', '/visitors/:id'],
  requirePermission('GUEST_VIEW', 'GUEST_MANAGE'),
  (req, res, next) => guestController.getVisitorProfile(req, res, next)
);

// Update Guest Profile
guestsRouter.patch(
  ['/:id', '/visitors/:id'],
  requirePermission('GUEST_UPDATE', 'GUEST_MANAGE'),
  (req, res, next) => guestController.updateProfile(req, res, next)
);

// Block & Unblock Guest
guestsRouter.post(
  ['/:id/block', '/visitors/:id/block'],
  requirePermission('GUEST_BLOCK', 'GUEST_MANAGE'),
  (req, res, next) => guestController.blockGuest(req, res, next)
);

guestsRouter.post(
  ['/:id/unblock', '/visitors/:id/unblock'],
  requirePermission('GUEST_BLOCK', 'GUEST_MANAGE'),
  (req, res, next) => guestController.unblockGuest(req, res, next)
);

// Convert Guest to Member
guestsRouter.post(
  ['/:id/convert-member', '/visitors/:id/convert-member'],
  requirePermission('GUEST_CONVERT_MEMBER', 'MEMBER_CREATE', 'GUEST_MANAGE'),
  (req, res, next) => guestController.convertMember(req, res, next)
);

// Check-In & Check-Out Desk on Guest Object
guestsRouter.post(
  ['/:id/check-in', '/visitors/:id/check-in'],
  requirePermission('GUEST_VISIT_CREATE', 'GUEST_MANAGE'),
  (req, res, next) => guestController.checkInGuest(req, res, next)
);

guestsRouter.post(
  ['/:id/check-out', '/visitors/:id/check-out'],
  requirePermission('GUEST_VISIT_UPDATE', 'GUEST_MANAGE'),
  (req, res, next) => guestController.checkOutGuest(req, res, next)
);

// Pass Generation
guestsRouter.post(
  ['/:id/pass', '/visitors/:id/pass'],
  requirePermission('GUEST_VIEW', 'GUEST_MANAGE'),
  (req, res, next) => guestController.generatePass(req, res, next)
);

// Also attach sub-routes to main guestsRouter for backwards compatibility with `/api/guest-management/*`
guestsRouter.use('/visits', guestVisitsRouter);
guestsRouter.use('/requests', guestRequestsRouter);
guestsRouter.use('/enquiries', guestEnquiriesRouter);
guestsRouter.use('/events', guestEventsRouter);

module.exports = {
  guestsRouter,
  guestVisitsRouter,
  guestRequestsRouter,
  guestEnquiriesRouter,
  guestEventsRouter
};
