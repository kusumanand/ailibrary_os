/**
 * Guest Management Route Facade
 * Strictly delegates to backend/modules/guests/guests.routes.js for SRP compliance.
 */
const {
  guestsRouter,
  guestVisitsRouter,
  guestRequestsRouter,
  guestEnquiriesRouter,
  guestEventsRouter
} = require('../modules/guests/guests.routes');

module.exports = {
  guestsRouter,
  guestVisitsRouter,
  guestRequestsRouter,
  guestEnquiriesRouter,
  guestEventsRouter
};
